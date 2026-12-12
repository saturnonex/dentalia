-- Dental AI — Migración 0002: rol de aplicación y Row Level Security (RLS).
-- Revisada a mano. Ver docs/adr/0005-aislamiento-multiempresa.md y SECURITY.md.
--
-- Modelo:
--   * dentalia_app: rol SIN login, sin BYPASSRLS, sin propiedad de tablas. La API se conecta
--     con un rol de login que es miembro de dentalia_app (se crea fuera de las migraciones
--     para no guardar contraseñas en Git; ver DEPLOYMENT.md).
--   * El backend fija por transacción (SET LOCAL vía set_config(..., true)):
--       app.current_org_id   -> clínica activa, ya validada contra Membership
--       app.current_user_id  -> User.id del usuario autenticado
--       app.current_auth_uid -> sub verificado del token de Supabase
--   * Sin esas variables, las políticas no devuelven filas.

-- 1. Rol de aplicación --------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dentalia_app') THEN
    CREATE ROLE dentalia_app NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO dentalia_app;

-- Sin DELETE en ninguna tabla. AuditLog es de solo inserción.
GRANT SELECT, INSERT, UPDATE ON "Organization" TO dentalia_app;
GRANT SELECT, INSERT, UPDATE ON "User" TO dentalia_app;
GRANT SELECT, INSERT, UPDATE ON "Membership" TO dentalia_app;
GRANT SELECT, INSERT ON "AuditLog" TO dentalia_app;

-- 2. Supabase expone el esquema public a los roles anon/authenticated mediante la Data API.
--    Estas tablas solo se acceden desde el backend: se retiran todos sus privilegios.
DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON "Organization", "User", "Membership", "AuditLog" FROM %I', r);
    END IF;
  END LOOP;
END
$$;

-- 3. Funciones de contexto ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION dentalia_current_org_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('app.current_org_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION dentalia_current_user_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION dentalia_current_auth_uid() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('app.current_auth_uid', true), '')::uuid $$;

-- Búsqueda acotada de un usuario por email para añadirlo como miembro.
-- SECURITY DEFINER para no abrir SELECT global sobre "User": devuelve solo el id y
-- únicamente si hay una clínica activa en el contexto.
CREATE OR REPLACE FUNCTION dentalia_find_user_id_by_email(p_email text) RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = public, pg_temp
  AS $$
    SELECT u."id" FROM "User" u
    WHERE dentalia_current_org_id() IS NOT NULL
      AND u."email" = lower(p_email)
    LIMIT 1
  $$;

REVOKE ALL ON FUNCTION dentalia_find_user_id_by_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION dentalia_current_org_id() TO dentalia_app;
GRANT EXECUTE ON FUNCTION dentalia_current_user_id() TO dentalia_app;
GRANT EXECUTE ON FUNCTION dentalia_current_auth_uid() TO dentalia_app;
GRANT EXECUTE ON FUNCTION dentalia_find_user_id_by_email(text) TO dentalia_app;

-- 4. Activar RLS (FORCE: también aplica al propietario) ------------------------------------
ALTER TABLE "Organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Organization" FORCE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" FORCE ROW LEVEL SECURITY;
ALTER TABLE "Membership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Membership" FORCE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" FORCE ROW LEVEL SECURITY;

-- 5. Políticas ----------------------------------------------------------------------------

-- Membership: lectura de la clínica activa o de las membresías propias (para /me y para
-- validar la clínica activa). Escritura solo dentro de la clínica activa.
CREATE POLICY membership_select ON "Membership" FOR SELECT TO dentalia_app
  USING ("organizationId" = dentalia_current_org_id() OR "userId" = dentalia_current_user_id());
CREATE POLICY membership_insert ON "Membership" FOR INSERT TO dentalia_app
  WITH CHECK ("organizationId" = dentalia_current_org_id());
CREATE POLICY membership_update ON "Membership" FOR UPDATE TO dentalia_app
  USING ("organizationId" = dentalia_current_org_id())
  WITH CHECK ("organizationId" = dentalia_current_org_id());

-- Organization: la clínica activa, o las clínicas donde el usuario tiene membresía activa.
-- El alta de una clínica nueva fija app.current_org_id al id generado antes del INSERT.
CREATE POLICY organization_select ON "Organization" FOR SELECT TO dentalia_app
  USING (
    "id" = dentalia_current_org_id()
    OR "id" IN (
      SELECT m."organizationId" FROM "Membership" m
      WHERE m."userId" = dentalia_current_user_id() AND m."status" = 'ACTIVE'
    )
  );
CREATE POLICY organization_insert ON "Organization" FOR INSERT TO dentalia_app
  WITH CHECK ("id" = dentalia_current_org_id());
CREATE POLICY organization_update ON "Organization" FOR UPDATE TO dentalia_app
  USING ("id" = dentalia_current_org_id())
  WITH CHECK ("id" = dentalia_current_org_id());

-- User: el propio registro (por sub de Supabase o id) o los miembros de la clínica activa.
CREATE POLICY user_select ON "User" FOR SELECT TO dentalia_app
  USING (
    "supabaseUserId" = dentalia_current_auth_uid()
    OR "id" = dentalia_current_user_id()
    OR "id" IN (
      SELECT m."userId" FROM "Membership" m
      WHERE m."organizationId" = dentalia_current_org_id()
    )
  );
CREATE POLICY user_insert ON "User" FOR INSERT TO dentalia_app
  WITH CHECK ("supabaseUserId" = dentalia_current_auth_uid());
CREATE POLICY user_update ON "User" FOR UPDATE TO dentalia_app
  USING ("supabaseUserId" = dentalia_current_auth_uid())
  WITH CHECK ("supabaseUserId" = dentalia_current_auth_uid());

-- AuditLog: solo inserción y lectura de la clínica activa. Sin UPDATE ni DELETE.
CREATE POLICY audit_select ON "AuditLog" FOR SELECT TO dentalia_app
  USING ("organizationId" = dentalia_current_org_id());
CREATE POLICY audit_insert ON "AuditLog" FOR INSERT TO dentalia_app
  WITH CHECK (
    ("organizationId" IS NULL AND "actorUserId" = dentalia_current_user_id())
    OR "organizationId" = dentalia_current_org_id()
  );
