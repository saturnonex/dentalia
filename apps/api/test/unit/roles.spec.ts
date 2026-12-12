import { canAssignRole, hasAtLeastRole } from '../../src/authorization/roles.js';

describe('jerarquía de roles', () => {
  it.each([
    ['OWNER', 'STAFF', true],
    ['OWNER', 'OWNER', true],
    ['ADMIN', 'STAFF', true],
    ['ADMIN', 'ADMIN', true],
    ['ADMIN', 'OWNER', false],
    ['STAFF', 'STAFF', true],
    ['STAFF', 'ADMIN', false],
  ] as const)('%s cumple el mínimo %s: %s', (actual, required, expected) => {
    expect(hasAtLeastRole(actual, required)).toBe(expected);
  });

  it('solo OWNER puede asignar OWNER', () => {
    expect(canAssignRole('OWNER', 'OWNER')).toBe(true);
    expect(canAssignRole('ADMIN', 'OWNER')).toBe(false);
    expect(canAssignRole('STAFF', 'OWNER')).toBe(false);
  });

  it('ADMIN y OWNER pueden asignar ADMIN y STAFF; STAFF no puede asignar nada', () => {
    expect(canAssignRole('ADMIN', 'ADMIN')).toBe(true);
    expect(canAssignRole('ADMIN', 'STAFF')).toBe(true);
    expect(canAssignRole('OWNER', 'STAFF')).toBe(true);
    expect(canAssignRole('STAFF', 'STAFF')).toBe(false);
    expect(canAssignRole('STAFF', 'ADMIN')).toBe(false);
  });
});
