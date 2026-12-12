# ADR 0004: Selección de la clínica activa

- Estado: aceptada (2026-12-12)
- Contexto: un usuario puede pertenecer a varias clínicas. Nunca se confía en un organizationId del cliente.
- Alternativas: cabecera `X-Organization-Id` validada; organizationId en claims del JWT; organizationId en la ruta.
- Decisión: cabecera `X-Organization-Id`, validada en cada petición por `TenantGuard` contra `Membership` (ACTIVA) y `Organization` (ACTIVA). Sin membresía → 404 sin distinguir de inexistente. Los DTOs rechazan propiedades no declaradas, así que no se puede colar un organizationId en el cuerpo.
- Consecuencias: una consulta extra por petición (indexada). Los claims de JWT no sirven porque quedarían obsoletos al cambiar membresías.
