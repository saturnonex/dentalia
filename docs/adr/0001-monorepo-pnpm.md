# ADR 0001: Monorepo pnpm

- Estado: aceptada (2026-12-12)
- Contexto: frontend Next.js y backend NestJS deben estar separados pero compartir configuración de TypeScript, formato y CI.
- Alternativas: monorepo pnpm; dos repositorios.
- Decisión: monorepo pnpm con `apps/api` y `apps/web`.
- Consecuencias: un solo CI y lockfile; despliegues independientes por app. El código del frontend nunca importa del backend (sin compartir secretos ni variables de servidor).
