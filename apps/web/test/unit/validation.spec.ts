import { describe, expect, it } from 'vitest';
import { isUuid, validateClinicName, validateLogin, validateSignup } from '@/lib/validation';

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

describe('validateLogin', () => {
  it('normaliza el email y acepta credenciales completas', () => {
    const result = validateLogin(form({ email: '  Ana@Example.TEST ', password: 'x' }));
    expect(result).toEqual({ ok: true, value: { email: 'ana@example.test', password: 'x' } });
  });

  it('rechaza email vacío o inválido y contraseña vacía', () => {
    const result = validateLogin(form({ email: 'no-es-email', password: '' }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.email).toBeDefined();
      expect(result.errors.password).toBeDefined();
    }
  });

  it('trata campos ausentes o de tipo archivo como vacíos', () => {
    const data = new FormData();
    data.set('email', new Blob(['x']), 'file.txt');
    const result = validateLogin(data);
    expect(result.ok).toBe(false);
  });
});

describe('validateSignup', () => {
  const valid = { email: 'ana@example.test', password: 'clave1234', passwordConfirm: 'clave1234' };

  it('acepta un registro válido', () => {
    expect(validateSignup(form(valid))).toEqual({
      ok: true,
      value: { email: 'ana@example.test', password: 'clave1234' },
    });
  });

  it.each([
    ['corta', 'abc12', 'al menos 8'],
    ['sin números', 'soloLetras', 'letras y números'],
    ['sin letras', '12345678', 'letras y números'],
    ['demasiado larga (bytes)', `a1${'ñ'.repeat(40)}`, 'demasiado larga'],
  ])('rechaza contraseña %s', (_label, password, fragment) => {
    const result = validateSignup(form({ ...valid, password, passwordConfirm: password }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.password).toContain(fragment);
  });

  it('rechaza contraseñas que no coinciden', () => {
    const result = validateSignup(form({ ...valid, passwordConfirm: 'otra12345' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.passwordConfirm).toBeDefined();
  });
});

describe('validateClinicName', () => {
  it('recorta espacios y aplica 2..120 como la API', () => {
    expect(validateClinicName(form({ name: '  TEST Clínica  ' }))).toEqual({
      ok: true,
      value: { name: 'TEST Clínica' },
    });
    expect(validateClinicName(form({ name: ' a ' })).ok).toBe(false);
    expect(validateClinicName(form({ name: 'x'.repeat(121) })).ok).toBe(false);
    expect(validateClinicName(form({ name: 'x'.repeat(120) })).ok).toBe(true);
  });
});

describe('isUuid', () => {
  it('solo acepta uuids', () => {
    expect(isUuid('6f1c2a7e-3b4d-4c5e-8f9a-0b1c2d3e4f50')).toBe(true);
    expect(isUuid('6f1c2a7e')).toBe(false);
    expect(isUuid("' OR 1=1 --")).toBe(false);
  });
});
