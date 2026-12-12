# Dental AI (dentalia)

SaaS multiempresa para automatizar tareas **administrativas** de clínicas dentales. Sin funciones clínicas.

Estado: **Fase 1 — Fundamentos (Task 001)**. Backend NestJS con autenticación Supabase, organizaciones, membresías, roles, aislamiento multiempresa (código + RLS) y auditoría. El frontend (`apps/web`) llega en la Task 002.

## Estructura

```
apps/api   Backend NestJS 12 (ESM) + Prisma 7 + PostgreSQL
apps/web   Reservado para Next.js (Task 002)
docs/adr   Decisiones de arquitectura
scripts/db Scripts SQL de operación (rol de login de la API)
```

## Requisitos

Node 22.12+, pnpm 10, PostgreSQL 16 (local o `docker compose up -d`).

## Arranque local

```bash
pnpm install
cp apps/api/.env.example apps/api/.env      # rellena valores locales; nunca los subas a Git
cd apps/api
pnpm prisma migrate deploy                   # usa MIGRATION_DATABASE_URL (rol propietario)
psql "$MIGRATION_DATABASE_URL" -v app_password='<contraseña local>' -f ../../scripts/db/create-app-login-role.sql
pnpm start:dev                               # API en http://localhost:3000, OpenAPI en /docs
```

## Comandos

| Comando             | Qué hace                                            |
| ------------------- | --------------------------------------------------- |
| `pnpm lint`         | ESLint (typescript-eslint strict type-checked)      |
| `pnpm typecheck`    | TypeScript strict                                   |
| `pnpm test`         | Pruebas unitarias                                   |
| `pnpm test:e2e`     | Pruebas e2e contra PostgreSQL de pruebas (`*_test`) |
| `pnpm format:check` | Prettier                                            |

## Documentación

[ARCHITECTURE](ARCHITECTURE.md) · [SECURITY](SECURITY.md) · [DATA-MODEL](DATA-MODEL.md) · [API-DOCUMENTATION](API-DOCUMENTATION.md) · [API-CONNECTORS](API-CONNECTORS.md) · [DEPLOYMENT](DEPLOYMENT.md) · [TESTING](TESTING.md) · [CHANGELOG](CHANGELOG.md) · [CLAUDE.md](CLAUDE.md)
