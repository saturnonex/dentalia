import type { MembershipRole } from '../generated/prisma/enums.js';

/** Jerarquía de roles: un rol incluye los permisos de los inferiores. */
const ROLE_RANK: Record<MembershipRole, number> = {
  STAFF: 1,
  ADMIN: 2,
  OWNER: 3,
};

export function hasAtLeastRole(actual: MembershipRole, required: MembershipRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}

/**
 * Roles que un miembro puede asignar a otros. Solo OWNER puede crear o nombrar OWNER;
 * ADMIN puede gestionar STAFF y ADMIN.
 */
export function canAssignRole(actor: MembershipRole, target: MembershipRole): boolean {
  if (target === 'OWNER') return actor === 'OWNER';
  return hasAtLeastRole(actor, 'ADMIN');
}
