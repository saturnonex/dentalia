# ADR 0003: Verificación de sesiones de Supabase con JWKS

- Estado: aceptada (2026-12-12)
- Contexto: el backend debe validar los access tokens de Supabase Auth en cada petición.
- Alternativas: JWKS asimétrico verificado localmente; llamar a `/auth/v1/user` en cada petición; secreto HS256 compartido.
- Decisión: JWKS asimétrico con `jose` (`createRemoteJWKSet`), algoritmos ES256/RS256, comprobando `iss`, `aud`, `exp`, `sub` uuid, `role=authenticated` y no anónimo. Referencia: https://supabase.com/docs/guides/auth/jwts
- Consecuencias: sin latencia de red por petición (JWKS en caché). Requiere JWT Signing Keys asimétricas en el proyecto Supabase. Un token revocado sigue siendo válido hasta `exp` (riesgo documentado en SECURITY.md).
