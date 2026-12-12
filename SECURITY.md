# Seguridad y protección de datos

> Este documento describe controles técnicos. No constituye una declaración de cumplimiento del RGPD/LOPDGDD; esa evaluación requiere a la clínica (responsable) y asesoría jurídica.

## Controles implementados (Task 001)

| Área              | Control                                                                                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticación     | JWT de Supabase verificados con JWKS asimétrico (ES256/RS256). Se rechazan HS256, `alg: none`, emisor/audiencia incorrectos, caducados, sesiones anónimas y roles distintos de `authenticated`. |
| Autorización      | Roles `OWNER` > `ADMIN` > `STAFF`. Solo OWNER asigna OWNER. Una clínica no puede quedarse sin OWNER activo (bloqueo `FOR UPDATE`).                                                              |
| Multiempresa      | `X-Organization-Id` solo selecciona; se valida contra `Membership` en cada petición. Clínica ajena o inexistente → 404 idéntico.                                                                |
| RLS               | `ENABLE` + `FORCE ROW LEVEL SECURITY` en `Organization`, `User`, `Membership`, `AuditLog`. Políticas por `app.current_org_id`. Sin contexto, 0 filas.                                           |
| Rol de BD         | `dentalia_app` (grupo, NOLOGIN, sin BYPASSRLS, sin propiedad de tablas, sin DELETE). La API usa `dentalia_app_login`, miembro de ese grupo.                                                     |
| Supabase Data API | Se revocan todos los privilegios de `anon` y `authenticated` sobre las tablas del backend.                                                                                                      |
| Validación        | DTOs con class-validator; propiedades no declaradas → 400 (impide inyectar `organizationId`).                                                                                                   |
| Rate limiting     | 120 peticiones/min por IP; registro de clínicas 10/hora por IP.                                                                                                                                 |
| Cabeceras         | helmet; CORS por lista blanca; OpenAPI desactivado en producción.                                                                                                                               |
| Auditoría         | Solo inserción (sin UPDATE/DELETE para la API), en la misma transacción; metadata sin claves con datos personales; IP solo como HMAC si hay `AUDIT_IP_HASH_SECRET`.                             |
| Errores           | Respuestas sin detalles internos; logs con requestId y ruta declarada, sin cuerpos de petición.                                                                                                 |
| Secretos          | Solo variables de entorno; `.env` ignorado por Git; validación al arrancar sin imprimir valores.                                                                                                |

## Controles de la web (Task 002)

| Área           | Control                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Sesión         | Cookies de Supabase `httpOnly`, `SameSite=Lax`, `Secure` en producción. El token no es accesible desde JavaScript.                |
| Secretos       | Sin variables `NEXT_PUBLIC_`. La configuración se valida en ejecución y rechaza una clave `sb_secret_` en lugar de la publicable. |
| Verificación   | `getClaims()` en el proxy y en cada página protegida; la API vuelve a verificar el token y la membresía.                          |
| CSRF           | Server Actions (Next.js compara `Origin` y `Host`); cookies `SameSite=Lax`.                                                       |
| Redirecciones  | `next` limitado a rutas internas permitidas (`safeNextPath`).                                                                     |
| Clínica activa | Cookie `httpOnly` que solo selecciona; se descarta si no está en `/me`. La API valida la membresía (404 si es ajena).             |
| Enumeración    | El login no distingue email inexistente de contraseña incorrecta; el registro muestra siempre la misma pantalla.                  |
| Cabeceras      | `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, sin `X-Powered-By`.        |
| Fuerza bruta   | Límites de Supabase Auth (configurables en el proyecto) y rate limiting de la API.                                                |
| Errores        | Mensajes en español sin detalles internos; se muestra el `requestId` de la API para soporte.                                      |

## Datos tratados en esta fase

| Dato                                                           | Finalidad                               | Conservación                                                       |
| -------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------ |
| Email y `sub` de Supabase del personal de la clínica           | Identificar al usuario y sus membresías | Mientras la cuenta esté activa (política de eliminación pendiente) |
| Nombre de la clínica                                           | Gestión de la organización              | Mientras el contrato esté activo                                   |
| Auditoría (acción, ids, roles, requestId, HMAC de IP opcional) | Trazabilidad de operaciones sensibles   | Pendiente de definir con la clínica                                |

No se almacenan datos de pacientes ni información clínica.

Subencargados en esta fase: Supabase (autenticación y, previsiblemente, PostgreSQL). La base jurídica la determina la clínica.

## Pendiente (no implementado)

- MFA para OWNER/ADMIN (Supabase MFA + comprobación de `aal` en el token).
- CSP completa en la web (`script-src` con nonces).
- Recuperación de contraseña desde la web.
- Política de conservación y eliminación (incluido el borrado de usuarios de Supabase y su reflejo local).
- Revocación inmediata de sesiones: un token válido sigue funcionando hasta caducar.
- Procedimiento de gestión de incidentes y brechas.
- Backups y pruebas de restauración.
- `POST /memberships` revela si un email está registrado en la plataforma a un ADMIN; se sustituirá por invitaciones por email.
- Sentry y logs estructurados con redacción.

## Reportar vulnerabilidades

Contactar con el propietario del repositorio de forma privada. No abrir issues públicos con detalles de vulnerabilidades.
