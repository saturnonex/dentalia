# API

La especificación OpenAPI completa se sirve en `/docs` (y `/docs-json`) fuera de producción.

Autenticación: `Authorization: Bearer <access_token de Supabase>` en todas las rutas salvo `/health`.
Rutas de clínica: además `X-Organization-Id: <uuid>`; el backend valida la membresía.

| Método y ruta                  | Rol mínimo  | Cuerpo                          | Respuestas                                                                    |
| ------------------------------ | ----------- | ------------------------------- | ----------------------------------------------------------------------------- |
| `GET /health`                  | público     | —                               | 200, 503                                                                      |
| `GET /me`                      | autenticado | —                               | 200 `{ id, email, displayName, organizations[] }`, 401                        |
| `POST /organizations`          | autenticado | `{ name }` (2–120)              | 201 `{ id, name, slug, status, createdAt, role }`, 400, 401, 429              |
| `GET /organizations/current`   | STAFF       | —                               | 200, 400, 401, 404                                                            |
| `PATCH /organizations/current` | ADMIN       | `{ name }`                      | 200, 400, 401, 403, 404                                                       |
| `GET /memberships`             | STAFF       | —                               | 200 `[{ id, role, status, createdAt, user }]`                                 |
| `POST /memberships`            | ADMIN       | `{ email, role }`               | 201, 403 (rol no asignable), 404 (usuario no registrado), 409 (ya es miembro) |
| `PATCH /memberships/:id`       | OWNER       | `{ role?, status? }`            | 200, 400, 404, 409 (último OWNER)                                             |
| `GET /audit-logs`              | ADMIN       | query `limit` (1–100), `cursor` | 200 `{ items[], nextCursor }`                                                 |

Formato de error: `{ statusCode, error, message, requestId }`.

Códigos relevantes: 401 token ausente/inválido; 404 clínica ajena, inexistente o sin membresía activa (no se distingue); 403 rol insuficiente; 400 validación o propiedades no permitidas.
