# Conectores externos

| Proveedor     | Estado                                                                                                            | Uso                                                                                                                                     | Documentación                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Supabase Auth | Implementado (verificación de tokens). Probado con JWKS de pruebas; **pendiente de probar con un proyecto real**. | Verificación de access tokens con `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json`, emisor `https://<ref>.supabase.co/auth/v1` | https://supabase.com/docs/guides/auth/jwts |

Requisito: el proyecto Supabase debe usar JWT Signing Keys asimétricas. No se implementa verificación local HS256.

El backend no usa la service role key ni `@supabase/supabase-js`.

WhatsApp, webchat, calendarios y OpenAI se documentarán en sus fases.
