import { validateEnv } from '../../src/config/env.validation.js';

const base = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db_test',
  SUPABASE_URL: 'https://example.supabase.co',
};

describe('validateEnv', () => {
  it('acepta una configuración mínima válida y aplica valores por defecto', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.SUPABASE_JWT_AUDIENCE).toBe('authenticated');
  });

  it('rechaza si falta DATABASE_URL sin mostrar valores', () => {
    const rest: Record<string, unknown> = { ...base };
    delete rest['DATABASE_URL'];
    expect(() => validateEnv(rest)).toThrow(/DATABASE_URL/);
  });

  it('rechaza SUPABASE_URL que no es una URL', () => {
    expect(() => validateEnv({ ...base, SUPABASE_URL: 'no-es-url' })).toThrow(/SUPABASE_URL/);
  });

  it('exige https para Supabase en producción', () => {
    expect(() =>
      validateEnv({ ...base, NODE_ENV: 'production', SUPABASE_URL: 'http://127.0.0.1:54321' }),
    ).toThrow(/https/);
  });

  it('rechaza un NODE_ENV desconocido', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('no incluye secretos en el mensaje de error', () => {
    try {
      validateEnv({ ...base, SUPABASE_URL: 'secreto-super-privado' });
    } catch (error) {
      expect(String(error)).not.toContain('secreto-super-privado');
    }
  });
});
