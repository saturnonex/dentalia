# ADR 0006: Roles fijos OWNER, ADMIN, STAFF

- Estado: aceptada (2026-12-12)
- Decisión: tres roles jerárquicos en código. OWNER gestiona miembros y roles; ADMIN añade miembros (no OWNER), edita la clínica y lee auditoría; STAFF lee la clínica y su equipo. Siempre debe existir un OWNER activo (bloqueo `FOR UPDATE`).
- Alternativas descartadas por ahora: permisos configurables por clínica.
- Consecuencias: simple de auditar y probar; permisos finos cuando haya una necesidad real.
