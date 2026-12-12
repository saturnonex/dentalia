/** Formas de las respuestas de la API (ver API-DOCUMENTATION.md), con comprobación en tiempo de ejecución. */

export type Role = 'OWNER' | 'ADMIN' | 'STAFF';
const ROLES: readonly string[] = ['OWNER', 'ADMIN', 'STAFF'];

export interface MeOrganization {
  organizationId: string;
  name: string;
  slug: string;
  role: Role;
}

export interface Me {
  id: string;
  email: string;
  displayName: string | null;
  organizations: MeOrganization[];
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: string;
  createdAt: string;
}

export interface RegisteredOrganization extends Organization {
  role: Role;
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isRole(value: unknown): value is Role {
  return isString(value) && ROLES.includes(value);
}

export class InvalidApiResponseError extends Error {
  constructor(what: string) {
    super(`Respuesta inesperada de la API: ${what}`);
    this.name = 'InvalidApiResponseError';
  }
}

function parseMeOrganization(value: unknown): MeOrganization {
  if (
    !isObject(value) ||
    !isString(value.organizationId) ||
    !isString(value.name) ||
    !isString(value.slug) ||
    !isRole(value.role)
  ) {
    throw new InvalidApiResponseError('organización de /me');
  }
  return {
    organizationId: value.organizationId,
    name: value.name,
    slug: value.slug,
    role: value.role,
  };
}

export function parseMe(value: unknown): Me {
  if (
    !isObject(value) ||
    !isString(value.id) ||
    !isString(value.email) ||
    !(value.displayName === null || isString(value.displayName)) ||
    !Array.isArray(value.organizations)
  ) {
    throw new InvalidApiResponseError('/me');
  }
  return {
    id: value.id,
    email: value.email,
    displayName: value.displayName,
    organizations: value.organizations.map(parseMeOrganization),
  };
}

export function parseOrganization(value: unknown): Organization {
  if (
    !isObject(value) ||
    !isString(value.id) ||
    !isString(value.name) ||
    !isString(value.slug) ||
    !isString(value.status) ||
    !isString(value.createdAt)
  ) {
    throw new InvalidApiResponseError('organización');
  }
  return {
    id: value.id,
    name: value.name,
    slug: value.slug,
    status: value.status,
    createdAt: value.createdAt,
  };
}

export function parseRegisteredOrganization(value: unknown): RegisteredOrganization {
  const organization = parseOrganization(value);
  if (!isObject(value) || !isRole(value.role)) throw new InvalidApiResponseError('registro');
  return { ...organization, role: value.role };
}
