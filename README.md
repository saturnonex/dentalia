# Dental AI (dentalia)

SaaS multiempresa para automatizar tareas **administrativas** de clínicas dentales. Sin funciones clínicas.

Estado: **Fase 1 — Fundamentos (Task 002)**. Backend NestJS con autenticación Supabase, organizaciones, membresías, roles, aislamiento multiempresa (código + RLS) y auditoría (Task 001). Web Next.js con registro, confirmación de email, login, alta de clínica y panel mínimo (Task 002).

## Estructura

```
apps/api   Backend NestJS 12 (ESM) + Prisma 7 + PostgreSQL
apps/web   Web Next.js 16 (App Router) con Supabase Auth en el servidor
docs/adr   Decisiones de arquitectura
scripts/db Scripts SQL de operación (rol de login de la API)
```

## Requisitos

Node 22.12+, pnpm 10, PostgreSQL 16 (local o `docker compose up -d`) y un proyecto Supabase de pruebas para la web.

## Arranque local

```bash
pnpm install
cp apps/api/.env.example apps/api/.env      # rellena valores locales; nunca los subas a Git
cd apps/api
pnpm prisma migrate deploy                   # usa MIGRATION_DATABASE_URL (rol propietario)
psql "$MIGRATION_DATABASE_URL" -v app_password='<contraseña local>' -f ../../scripts/db/create-app-login-role.sql
pnpm start:dev                               # API en http://localhost:3000, OpenAPI en /docs
```

Web (en otra terminal):

```bash
cp apps/web/.env.example apps/web/.env.local  # URL y clave PUBLICABLE de tu Supabase de pruebas
pnpm --filter @dentalia/web check:supabase   # comprueba el proyecto sin imprimir claves
pnpm --filter @dentalia/web dev              # http://localhost:3001
```

## Comandos

| Comando             | Qué hace                                           |
| ------------------- | -------------------------------------------------- |
| `pnpm lint`         | ESLint (typescript-eslint strict type-checked)     |
| `pnpm typecheck`    | TypeScript strict                                  |
| `pnpm test`         | Pruebas unitarias                                  |
| `pnpm test:e2e`     | Pruebas e2e de la API contra PostgreSQL (`*_test`) |
| `pnpm test:e2e:web` | E2E de la web en navegador (ver TESTING.md)        |
| `pnpm format:check` | Prettier                                           |

## Documentación

[ARCHITECTURE](ARCHITECTURE.md) · [SECURITY](SECURITY.md) · [DATA-MODEL](DATA-MODEL.md) · [API-DOCUMENTATION](API-DOCUMENTATION.md) · [API-CONNECTORS](API-CONNECTORS.md) · [DEPLOYMENT](DEPLOYMENT.md) · [TESTING](TESTING.md) · [CHANGELOG](CHANGELOG.md) · [CLAUDE.md](CLAUDE.md)
