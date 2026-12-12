# ADR 0011: Autenticación de la web solo en el servidor

- Estado: aceptada (2026-12-12)
- Contexto: la web necesita iniciar sesión con Supabase Auth y llamar a la API con el access token. Referencia: https://supabase.com/docs/guides/auth/server-side/nextjs
- Alternativas:
  1. Cliente de Supabase en el navegador y llamadas del navegador a la API (CORS). Expone el token a JavaScript y la URL de la API.
  2. Server Actions y Server Components con `@supabase/ssr` en el servidor; el navegador solo envía formularios.
- Decisión: alternativa 2. Variables sin prefijo `NEXT_PUBLIC_`; cookies de sesión `httpOnly`, `SameSite=Lax` y `Secure` en producción; `getClaims()` en el proxy y en cada página protegida; la API sigue verificando el token por su cuenta. Las Server Actions de Next.js comprueban el origen de la petición (protección CSRF).
- Consecuencias: un XSS no puede leer el token. Una función futura que necesite Supabase en el navegador (por ejemplo, tiempo real) obligará a revisar esta decisión. La API ya no necesita CORS para la web, pero se mantiene la lista blanca.
