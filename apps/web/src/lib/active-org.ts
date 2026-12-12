import type { MeOrganization } from './api/types';

/** Cookie que recuerda la clínica activa. Es solo una preferencia: la API valida la membresía. */
export const ACTIVE_ORG_COOKIE = 'dentalia_active_org';

export function activeOrgCookieOptions(isProduction: boolean) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  };
}

/**
 * Elige la clínica activa entre las membresías que devolvió la API. Nunca acepta un id que
 * no esté en esa lista; si la cookie no coincide, usa la primera clínica.
 */
export function chooseActiveOrganization(
  organizations: readonly MeOrganization[],
  preferredId: string | undefined,
): MeOrganization | undefined {
  if (preferredId !== undefined) {
    const match = organizations.find((o) => o.organizationId === preferredId);
    if (match !== undefined) return match;
  }
  return organizations[0];
}
