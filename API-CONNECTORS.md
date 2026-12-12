# Conectores externos

| Proveedor           | Estado                                                                                                                                                          | Uso                                                                                                                                     | Documentación                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Supabase Auth       | Implementado (verificación de tokens). Probado con JWKS de pruebas; **pendiente de probar con un proyecto real**.                                               | Verificación de access tokens con `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json`, emisor `https://<ref>.supabase.co/auth/v1` | https://supabase.com/docs/guides/auth/jwts               |
| Supabase Auth (web) | Implementado con `@supabase/ssr` en el servidor de Next.js. Probado con un simulador local (ADR 0012); **pendiente de probar con el proyecto de pruebas real**. | `signUp`, `verifyOtp`, `exchangeCodeForSession`, `signInWithPassword`, `getClaims`, `signOut`                                           | https://supabase.com/docs/guides/auth/server-side/nextjs |

Requisito: el proyecto Supabase debe usar JWT Signing Keys asimétricas. No se implementa verificación local HS256.

El backend no usa la service role key ni `@supabase/supabase-js`. La web usa solo la clave publicable, desde el servidor.

WhatsApp, webchat, calendarios y OpenAI se documentarán en sus fases.
