# ADR 0007: Auditoría en tabla propia y transaccional

- Estado: aceptada (2026-12-12)
- Decisión: tabla `AuditLog` de solo inserción, escrita en la misma transacción que la operación (si falla, la operación se revierte). `metadata` rechaza claves con datos personales; la IP solo se guarda como HMAC si hay secreto configurado.
- Alternativas: servicio externo de logs (se valorará para retención a largo plazo).
- Consecuencias: trazabilidad fuerte; el crecimiento de la tabla requerirá una política de retención.
