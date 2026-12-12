import { randomBytes } from 'node:crypto';

/**
 * Genera un slug a partir del nombre con un sufijo aleatorio. El cliente no elige el slug,
 * así se evita usarlo para comprobar qué clínicas existen.
 */
export function buildOrganizationSlug(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  const suffix = randomBytes(3).toString('hex');
  return base.length > 0 ? `${base}-${suffix}` : `clinica-${suffix}`;
}
