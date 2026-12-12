# Task 002: frontend Next.js con login y registro de clínica

- Fase: 1 (Fundamentos). Estado: implementada, pendiente de revisión.
- Depende de: Task 001 (API NestJS, Supabase JWKS, multiempresa, RLS, auditoría).

## Qué se construye

`apps/web`: Next.js 16 (App Router, TypeScript strict) con:

1. Registro de usuario con email y contraseña (Supabase Auth) y confirmación por email.
2. Inicio y cierre de sesión.
3. Alta de clínica contra `POST /organizations` (el usuario queda como OWNER).
4. Panel mínimo con la clínica activa (`GET /me`, `GET /organizations/current`), selector de clínica si hay varias y lista de secciones futuras marcada como "Próximamente".
5. Script para comprobar un proyecto Supabase de pruebas y job de CI que lo ejecuta si existen los secretos.

## Arquitectura

```
Navegador ──(formularios, Server Actions)──▶ Next.js (servidor) ──▶ Supabase Auth
                                                    │
                                                    └──(Bearer access_token, X-Organization-Id)──▶ API NestJS ──▶ PostgreSQL (RLS)
```

- Todo el trabajo con Supabase ocurre en el servidor de Next.js (ADR 0011). El navegador no recibe la URL de la API, ni la clave publicable, ni el token (cookies `httpOnly`).
- `src/proxy.ts` refresca la sesión (`getClaims`, firma verificada con JWKS) y redirige según `src/lib/routes.ts`. Cada página protegida vuelve a verificar la sesión (`requireSession`).
- La clínica activa se guarda en la cookie `dentalia_active_org` (solo una preferencia). Solo se aceptan ids presentes en `/me` y la API vuelve a validar la membresía en cada petición.
- El parámetro `next` solo admite rutas internas de una lista permitida (sin redirecciones abiertas).

## Archivos

| Archivo                                   | Responsabilidad                                       |
| ----------------------------------------- | ----------------------------------------------------- |
| `src/lib/env.ts`                          | Configuración de servidor validada en ejecución       |
| `src/lib/routes.ts`                       | Reglas de navegación y `safeNextPath`                 |
| `src/lib/validation.ts`                   | Validación de formularios (servidor)                  |
| `src/lib/api/client.ts`, `types.ts`       | Cliente de la API con timeouts y respuestas validadas |
| `src/lib/supabase/*`                      | Clientes de Supabase (servidor y proxy), cookies      |
| `src/lib/session.ts`, `active-org.ts`     | Sesión verificada y clínica activa                    |
| `src/app/actions/*`                       | Server Actions: login, registro, logout, clínica      |
| `src/app/**/page.tsx`, `src/components/*` | Interfaz                                              |
| `src/app/auth/confirm/route.ts`           | Enlace de confirmación (`token_hash` y `code`)        |
| `scripts/check-supabase.ts`               | Comprobación del proyecto Supabase de pruebas         |
| `test/unit/*`, `e2e/*`                    | Pruebas                                               |

## Dependencias añadidas (exactas)

`next` 16.5.1, `react`/`react-dom` 19.3.1, `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.120.0.
Desarrollo: `@playwright/test` 1.66.0, `@next/eslint-plugin-next` 16.5.1, `eslint-plugin-react-hooks` 7.1.1, `@types/react` 19.3.3, `@types/react-dom` 19.3.0 y las mismas versiones de TypeScript, ESLint y Vitest que la API. Sin librerías de UI ni de validación: el alcance no las justifica.

## Riesgos

- Las pruebas e2e usan un Supabase Auth **simulado** (ADR 0012). La integración con un proyecto real queda verificada solo por `check:supabase` hasta que se configure el proyecto de pruebas.
- CSP sin restricción de `script-src` (Next.js necesita nonces); pendiente.
- La confirmación por enlace PKCE (`code`) solo funciona en el mismo navegador; se recomienda la plantilla con `token_hash` (DEPLOYMENT.md).

## Criterios de aceptación

1. Un usuario nuevo se registra, confirma el email y entra en el alta de clínica. ✔ e2e
2. Registra una clínica, queda como OWNER y ve su panel. ✔ e2e
3. Sin sesión, `/dashboard` y `/onboarding` redirigen al login; con sesión, login y registro redirigen al panel. ✔ e2e + unitarias
4. Credenciales incorrectas dan un mensaje genérico; email sin confirmar se indica. ✔ e2e
5. Las cookies de sesión son `httpOnly`; el HTML no contiene la clave ni la URL de la API. ✔ e2e
6. Una cookie de clínica activa con el id de otra clínica no da acceso a sus datos. ✔ e2e
7. `next` externo no redirige fuera de la aplicación. ✔ e2e + unitarias
8. Lint, tipos, unitarias, build y e2e pasan en CI.
