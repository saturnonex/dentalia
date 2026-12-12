import { describe, expect, it } from 'vitest';
import { chooseActiveOrganization } from '@/lib/active-org';
import type { MeOrganization } from '@/lib/api/types';

const a: MeOrganization = { organizationId: 'a', name: 'TEST A', slug: 'a', role: 'OWNER' };
const b: MeOrganization = { organizationId: 'b', name: 'TEST B', slug: 'b', role: 'STAFF' };

describe('chooseActiveOrganization', () => {
  it('respeta la preferencia si el usuario es miembro', () => {
    expect(chooseActiveOrganization([a, b], 'b')).toBe(b);
  });

  it('ignora una clínica ajena guardada en la cookie', () => {
    expect(chooseActiveOrganization([a, b], 'clinica-de-otro')).toBe(a);
  });

  it('devuelve undefined si no hay clínicas', () => {
    expect(chooseActiveOrganization([], 'a')).toBeUndefined();
  });
});
