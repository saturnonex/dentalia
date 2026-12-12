# Despliegue

> No hay despliegue automatizado todavía (Fase 8). Este documento recoge los pasos necesarios para conectar un entorno real.

## Base de datos (Supabase u otro PostgreSQL 16)

1. Revisar las migraciones de `apps/api/prisma/migrations/` antes de aplicarlas.
2. Aplicar con el rol propietario (en Supabase, `postgres`), nunca desde la API:
   `MIGRATION_DATABASE_URL=... pnpm --filter @dentalia/api exec prisma migrate deploy`
3. Crear el rol de login de la API (la contraseña viene de un gestor de secretos):
   `psql "$MIGRATION_DATABASE_URL" -v app_password="$APP_DB_PASSWORD" -f scripts/db/create-app-login-role.sql`
4. `DATABASE_URL` de la API usa `dentalia_app_login`. Con el pooler de Supabase, confirmar el modo y el formato de usuario del pooler antes de usarlo; las variables de contexto usan `set_config(..., true)` dentro de transacción, compatible con modo transacción.
5. Verificar: el rol no es superusuario, no tiene `BYPASSRLS` y no es dueño de las tablas (la prueba `rls.e2e-spec.ts` lo comprueba en local).

## Supabase Auth

- Activar JWT Signing Keys asimétricas (Project Settings → JWT Keys).
- `SUPABASE_URL=https://<ref>.supabase.co`, `SUPABASE_JWT_AUDIENCE=authenticated` (confirmar con un token real).

## Variables de entorno

Ver `apps/api/.env.example`. Secretos: `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `AUDIT_IP_HASH_SECRET`. Guardarlos en el gestor de secretos del entorno (GitHub Actions secrets, variables del proveedor de hosting); nunca en Git ni en chats.

## Producción

`NODE_ENV=production` desactiva OpenAPI y exige `https` en `SUPABASE_URL`. Pendiente: infraestructura, CI/CD de despliegue, Sentry, backups y alertas.
