# ADR 0002: Task 001 solo backend

- Estado: aceptada (2026-12-12)
- Contexto: los criterios de aceptación de la Task 001 (registro, login, membresía, aislamiento, auditoría) se verifican por API.
- Decisión: la Task 001 entrega solo backend; `apps/web` queda reservado. Login y registro con UI van en la Task 002.
- Consecuencias: el "inicio de sesión" lo realiza Supabase Auth en el cliente; en esta fase se prueba con tokens firmados por un JWKS de pruebas.
