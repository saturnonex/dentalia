# Changelog

## [0.2.0] — 2026-12-12 — Task 002: web con login y registro de clínica

### Añadido

- `apps/web`: Next.js 16 (App Router, TypeScript strict) con Supabase Auth en el servidor.
- Registro con confirmación de email, login, logout, alta de clínica (OWNER) y panel con selector de clínica.
- Cookies de sesión `httpOnly`, cabeceras de seguridad, protección contra redirecciones abiertas.
- Pruebas unitarias (Vitest) y e2e en navegador (Playwright) contra la API real, PostgreSQL y un Supabase Auth simulado.
- `check:supabase` y job de CI para validar el proyecto Supabase de pruebas con secretos.
- ADRs 0011 y 0012; plan en `docs/tasks/task-002-frontend-auth.md`.

## [0.1.0] — 2026-12-12 — Task 001: base multiempresa

### Añadido

- Monorepo pnpm con `apps/api` (NestJS 12, ESM, TypeScript strict) y `apps/web` reservado.
- Prisma 7 con PostgreSQL: `Organization`, `User`, `Membership`, `AuditLog` y tres migraciones.
- RLS forzado, rol `dentalia_app` sin BYPASSRLS y script de rol de login.
- Autenticación con Supabase Auth (JWKS asimétrico).
- Contexto multiempresa (`X-Organization-Id` validado contra membresías) y roles OWNER/ADMIN/STAFF.
- Endpoints: `/health`, `/me`, `/organizations`, `/memberships`, `/audit-logs`.
- Auditoría transaccional de operaciones sensibles.
- Pruebas unitarias y e2e (aislamiento entre clínicas y RLS), CI en GitHub Actions.
- Documentación y ADRs 0001–0010.
