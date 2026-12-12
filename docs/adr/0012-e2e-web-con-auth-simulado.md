# ADR 0012: E2E de la web con Supabase Auth simulado y API real

- Estado: aceptada (2026-12-12)
- Contexto: el recorrido completo (registro, confirmación, alta de clínica) necesita un proveedor de identidad. Usar un proyecto Supabase real en CI implica secretos, emails reales y límites de envío.
- Alternativas: Supabase real; Supabase CLI local (Docker, varios GB); servidor mínimo que imita los endpoints de Auth usados.
- Decisión: `e2e/support/fake-supabase-auth.ts`, un servidor de pruebas (solo 127.0.0.1) que implementa `signup`, `verify`, `token` (password y refresh), `user`, `logout` y el JWKS, firmando tokens ES256 con la misma forma que Supabase. La web y la **API real** (con PostgreSQL y RLS reales) apuntan a él. Así se prueba la verificación JWKS de la API y de `getClaims` de extremo a extremo.
- Consecuencias: si Supabase cambia el contrato, el simulador puede quedar desfasado; se mitiga con `check:supabase` y con una prueba manual contra el proyecto de pruebas antes del piloto. El simulador nunca se usa fuera de las pruebas.
