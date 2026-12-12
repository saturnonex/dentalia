# ADR 0008: Vitest + Supertest (sustituye a Jest del plan inicial)

- Estado: aceptada (2026-12-12)
- Contexto: el plan proponía Jest. NestJS 12 se publica como ESM (`"type": "module"`) y su plantilla oficial (`nestjs/typescript-starter`) usa Vitest; Jest con ESM requiere configuración experimental, y `ts-jest` no soporta TypeScript ≥ 7.
- Decisión: Vitest 4 + Supertest, siguiendo la plantilla oficial. Unitarias y e2e separadas; e2e en serie contra PostgreSQL real.
- Consecuencias: misma cobertura prevista con menos configuración.
