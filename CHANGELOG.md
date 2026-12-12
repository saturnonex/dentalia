# Changelog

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
