-- Crea (o actualiza) el rol de LOGIN que usa la API en ejecución.
-- Se ejecuta DESPUÉS de las migraciones (que crean el rol de grupo dentalia_app) y FUERA de
-- ellas, para no guardar contraseñas en Git.
--
-- Uso (la contraseña se pasa como variable de psql, nunca escrita en este archivo):
--   psql "$MIGRATION_DATABASE_URL" -v app_password="$APP_DB_PASSWORD" -f scripts/db/create-app-login-role.sql
--
-- El rol resultante: LOGIN, sin superusuario, sin BYPASSRLS, sin CREATEDB/CREATEROLE,
-- miembro de dentalia_app (hereda solo sus GRANTs y queda sujeto a sus políticas RLS).
\set ON_ERROR_STOP on

SELECT format(
  'CREATE ROLE dentalia_app_login LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT IN ROLE dentalia_app',
  :'app_password'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dentalia_app_login') \gexec

SELECT format('ALTER ROLE dentalia_app_login WITH LOGIN PASSWORD %L', :'app_password') \gexec
