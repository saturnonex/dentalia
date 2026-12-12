# Modelo de datos

Fuente de verdad: `apps/api/prisma/schema.prisma` y `apps/api/prisma/migrations/`.

| Tabla          | Campos                                                                                                     | Clave de aislamiento | Políticas RLS (`dentalia_app`)                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Organization` | id, name, slug (único, con sufijo aleatorio), status, createdAt, updatedAt                                 | `id`                 | SELECT: clínica activa o clínicas con membresía ACTIVA del usuario. INSERT/UPDATE: clínica activa.                 |
| `User`         | id, supabaseUserId (único), email (único), displayName, createdAt, updatedAt                               | — (global)           | SELECT: el propio usuario o miembros de la clínica activa. INSERT/UPDATE: solo el propio (`sub`).                  |
| `Membership`   | id, userId, organizationId, role, status, createdAt, updatedAt; único (userId, organizationId)             | `organizationId`     | SELECT: clínica activa o membresías propias. INSERT/UPDATE: clínica activa.                                        |
| `AuditLog`     | id, organizationId?, actorUserId?, action, entityType, entityId?, metadata, ipHash?, requestId?, createdAt | `organizationId`     | SELECT: clínica activa. INSERT: clínica activa, o sin clínica si el actor es el usuario actual. Sin UPDATE/DELETE. |

Enums: `OrganizationStatus` (ACTIVE, SUSPENDED), `MembershipRole` (OWNER, ADMIN, STAFF), `MembershipStatus` (ACTIVE, DISABLED).

Borrados: no hay DELETE en la API ni privilegio DELETE para `dentalia_app`; las relaciones usan `onDelete: Restrict`.

## Migraciones

| Migración                           | Contenido                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `20261212150247_init`               | Tablas, enums, índices y claves foráneas (generada por Prisma)                                                            |
| `20261212150300_rls_and_app_role`   | Rol `dentalia_app`, GRANTs, revocación a `anon`/`authenticated`, funciones de contexto, RLS y políticas (revisada a mano) |
| `20261212151500_user_lookup_policy` | Política de lectura de `User` para el rol propietario, necesaria para la función SECURITY DEFINER de búsqueda por email   |

Funciones SQL: `dentalia_current_org_id()`, `dentalia_current_user_id()`, `dentalia_current_auth_uid()`, `dentalia_find_user_id_by_email(text)` (SECURITY DEFINER; solo devuelve un id y solo con clínica activa).
