# Arquitectura

## Visión general

Monorepo pnpm. `apps/api` es una API REST NestJS 12 (ESM, TypeScript strict) que habla con PostgreSQL mediante Prisma 7 y el adaptador `@prisma/adapter-pg`. La identidad la gestiona Supabase Auth; la API solo verifica sus tokens.

## Flujo de una petición

1. `RequestIdMiddleware` asigna `X-Request-Id`.
2. `ThrottlerGuard` (global) aplica rate limiting por IP (120/min; registro de clínicas 10/hora).
3. `SupabaseAuthGuard` (global, salvo `@Public()`): verifica el JWT con el JWKS de Supabase (ES256/RS256, `iss`, `aud`, `exp`, `role=authenticated`, no anónimo) y resuelve o crea el `User` local por `sub`.
4. `TenantGuard` (solo rutas con `@OrgRoute(rol)`): lee `X-Organization-Id`, comprueba en BD una membresía ACTIVA del usuario en una organización ACTIVA (si no, 404) y el rol mínimo (si no, 403).
5. `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`).
6. El servicio ejecuta sus consultas con `PrismaService.withContext(ctx, fn)`: una transacción que fija `app.current_auth_uid`, `app.current_user_id` y `app.current_org_id` con `set_config(..., true)` para que las políticas RLS se apliquen.
7. Las operaciones sensibles escriben `AuditLog` en la misma transacción.
8. `AllExceptionsFilter` devuelve errores uniformes sin detalles internos.

## Módulos

| Módulo          | Responsabilidad                                                       |
| --------------- | --------------------------------------------------------------------- |
| `config`        | Validación de variables de entorno al arrancar (`AppConfig` tipado)   |
| `prisma`        | Cliente Prisma y transacciones con contexto de seguridad              |
| `auth`          | Verificación JWT de Supabase, guard global, `@Public`, `@CurrentUser` |
| `tenancy`       | `TenantGuard`, `@OrgRoute`, `@CurrentTenant`                          |
| `authorization` | Jerarquía de roles y reglas de asignación                             |
| `users`         | Sincronización del usuario de Supabase, `GET /me`                     |
| `organizations` | Registro y gestión de la clínica activa                               |
| `memberships`   | Miembros, roles y desactivación                                       |
| `audit`         | Escritura y consulta de auditoría                                     |
| `health`        | `GET /health`                                                         |

## Aislamiento multiempresa: dos capas

1. **Código**: el `organizationId` solo procede de `TenantGuard`; todas las consultas filtran por él.
2. **Base de datos**: RLS forzado en todas las tablas; la API se conecta con un rol sin `BYPASSRLS` ni propiedad de tablas. Un fallo de filtrado en el código no expone datos de otra clínica.

Decisiones detalladas en [docs/adr](docs/adr).
