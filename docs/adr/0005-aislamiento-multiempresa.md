# ADR 0005: Aislamiento multiempresa en dos capas (código + RLS)

- Estado: aceptada (2026-12-12)
- Contexto: CLAUDE.md exige aislamiento en backend y en base de datos, y advierte que RLS no protege una conexión privilegiada.
- Alternativas: solo filtros en código; solo RLS; ambos.
- Decisión: ambos. Las consultas filtran por el organizationId de `TenantGuard`, y además todas las tablas tienen `FORCE ROW LEVEL SECURITY` con políticas basadas en `app.current_org_id`, fijado con `set_config(..., true)` dentro de una transacción por operación. La API se conecta con `dentalia_app_login` (miembro de `dentalia_app`: sin superusuario, sin BYPASSRLS, sin propiedad de tablas, sin DELETE). Las migraciones usan el rol propietario.
- Consecuencias: cada operación es una transacción. Las inserciones de auditoría usan `createMany` (sin RETURNING) porque las entradas sin clínica no son legibles. La búsqueda por email usa una función SECURITY DEFINER acotada. Las pruebas `rls.e2e-spec.ts` verifican privilegios y políticas.
