# ADR 0010: Rol de login de la API fuera de las migraciones

- Estado: aceptada (2026-12-12)
- Contexto: las migraciones están en Git; una contraseña en ellas sería un secreto comprometido.
- Decisión: las migraciones crean el rol de grupo `dentalia_app` (NOLOGIN). El rol de login `dentalia_app_login` se crea con `scripts/db/create-app-login-role.sql`, recibiendo la contraseña como variable de psql desde el gestor de secretos.
- Consecuencias: un paso manual más al preparar un entorno (documentado en DEPLOYMENT.md y automatizado en CI).
