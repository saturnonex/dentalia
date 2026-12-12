# Pruebas

| Suite     | Comando         | Ficheros             | Qué cubre                                                                                      |
| --------- | --------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| Unitarias | `pnpm test`     | `apps/api/test/unit` | Verificador JWT, extracción Bearer, roles, validación de entorno, slugs, metadata de auditoría |
| E2E       | `pnpm test:e2e` | `apps/api/test/e2e`  | Auth, registro de clínica, membresías y roles, auditoría, aislamiento entre clínicas, RLS      |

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
