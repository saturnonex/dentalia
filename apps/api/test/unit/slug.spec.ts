import { buildOrganizationSlug } from '../../src/organizations/slug.js';

describe('buildOrganizationSlug', () => {
  it('normaliza acentos y añade un sufijo aleatorio', () => {
    expect(buildOrganizationSlug('Clínica Dental Muñoz')).toMatch(
      /^clinica-dental-munoz-[0-9a-f]{6}$/,
    );
  });

  it('genera slugs distintos para el mismo nombre', () => {
    expect(buildOrganizationSlug('Demo')).not.toBe(buildOrganizationSlug('Demo'));
  });

  it('usa un prefijo genérico si el nombre no tiene caracteres válidos', () => {
    expect(buildOrganizationSlug('¡¡!!')).toMatch(/^clinica-[0-9a-f]{6}$/);
  });
});
