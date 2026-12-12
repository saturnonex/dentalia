# Pruebas

| Suite     | Comando             | Ficheros             | Qué cubre                                                                                      |
| --------- | ------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| Unitarias | `pnpm test`         | `apps/api/test/unit` | Verificador JWT, extracción Bearer, roles, validación de entorno, slugs, metadata de auditoría |
| E2E       | `pnpm test:e2e`     | `apps/api/test/e2e`  | Auth, registro de clínica, membresías y roles, auditoría, aislamiento entre clínicas, RLS      |
| Web unit  | `pnpm test`         | `apps/web/test/unit` | Validación, rutas y `next`, configuración, cliente de la API, clínica activa, errores de Auth  |
| Web E2E   | `pnpm test:e2e:web` | `apps/web/e2e`       | Registro, confirmación, login, alta de clínica, panel, logout, cookies, cabeceras, aislamiento |

## E2E

- Usan la aplicación real (mismos guards, pipes y filtros); solo se sustituye el JWKS remoto de Supabase por un JWKS local generado en cada ejecución.
- La API de pruebas se conecta con `dentalia_app_login` para ejercitar RLS de verdad.
- Exigen `TEST_DATABASE_URL` y `TEST_MIGRATION_DATABASE_URL` cuyo nombre de base de datos termine en `_test`; si no, abortan.
- `globalSetup` aplica las migraciones (`prisma migrate deploy`); cada fichero vacía las tablas con el rol propietario.
- Datos ficticios: clínicas `TEST ...` y emails `@example.test`.

## Preparación local

```bash
createdb dentalia_test   # con dueño = rol propietario (no superusuario)
cd apps/api && MIGRATION_DATABASE_URL=$TEST_MIGRATION_DATABASE_URL pnpm exec prisma migrate deploy
psql "$TEST_MIGRATION_DATABASE_URL" -v app_password='<local>' -f ../../scripts/db/create-app-login-role.sql
pnpm test:e2e
```

CI (`.github/workflows/ci.yml`) reproduce estos pasos con un PostgreSQL 16 de servicio.

## E2E de la web

- Playwright (Chromium) contra `next start`, la **API real** compilada y PostgreSQL real (base `*_e2e`, rol `dentalia_app_login`, RLS activo).
- Supabase Auth se sustituye por `apps/web/e2e/support/fake-supabase-auth.ts` (ADR 0012): firma tokens ES256 y publica su JWKS, así que la API y `getClaims` verifican firmas de verdad. No se envían emails: la prueba lee el token de confirmación del simulador.
- Datos ficticios: clínicas `TEST ...` y emails `@example.test`.

```bash
createdb dentalia_e2e   # dueño = rol propietario
cd apps/api && MIGRATION_DATABASE_URL=<owner>/dentalia_e2e pnpm exec prisma migrate deploy
psql <owner>/dentalia_e2e -v app_password='<local>' -f ../../scripts/db/create-app-login-role.sql
pnpm --filter @dentalia/api build && pnpm --filter @dentalia/web build
E2E_DATABASE_URL=postgresql://dentalia_app_login:<local>@localhost:5432/dentalia_e2e pnpm test:e2e:web
```

Si el Chromium instalado no coincide con la versión de Playwright, indica su ruta en `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

## Proyecto Supabase de pruebas

`pnpm --filter @dentalia/web check:supabase` comprueba (sin crear usuarios ni imprimir claves) que el proyecto publica claves ES256/RS256, que la clave publicable es válida y que el registro por email y la confirmación están activos. En CI, el job `supabase-test-project` lo ejecuta si existen los secretos `SUPABASE_TEST_URL` y `SUPABASE_TEST_PUBLISHABLE_KEY`.
