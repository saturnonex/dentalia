import type { Request } from 'express';
import type { MembershipRole } from '../generated/prisma/enums.js';

/** Identidad verificada a partir del token de Supabase. */
export interface AuthPrincipal {
  authUid: string;
  email: string;
}

/** Usuario local resuelto a partir del principal verificado. */
export interface CurrentUserContext {
  id: string;
  authUid: string;
  email: string;
}

/** Clínica activa, validada contra Membership en base de datos. */
export interface TenantContext {
  organizationId: string;
  membershipId: string;
  role: MembershipRole;
}

export interface AppRequest extends Request {
  requestId?: string;
  principal?: AuthPrincipal;
  currentUser?: CurrentUserContext;
  tenant?: TenantContext;
}
