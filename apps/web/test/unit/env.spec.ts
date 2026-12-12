import { describe, expect, it } from 'vitest';
import { ConfigError, parseServerEnv } from '@/lib/env';

const base = {
  APP_URL: 'http://localhost:3001/',
  API_BASE_URL: 'http://localhost:3000',
  SUPABASE_URL: 'https://abc.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
};

describe('parseServerEnv', () => {
  it('acepta una configuración válida y quita barras finales', () => {
    const env = parseServerEnv({ ...base, NODE_ENV: 'development' });
    expect(env.appUrl).toBe('http://localhost:3001');
    expect(env.isProduction).toBe(false);
  });

  it('nombra las variables que faltan sin mostrar valores', () => {
    expect(() => parseServerEnv({ ...base, SUPABASE_URL: '', API_BASE_URL: undefined })).toThrow(
      /SUPABASE_URL.*|API_BASE_URL/,
    );
    try {
      parseServerEnv({ ...base, SUPABASE_PUBLISHABLE_KEY: '' });
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect(String(error)).not.toContain('sb_publishable_test');
    }
  });

  it('rechaza una clave secreta de Supabase', () => {
    expect(() => parseServerEnv({ ...base, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abcdef' })).toThrow(
      /clave secreta/,
    );
  });

  it('en producción exige https salvo en hosts locales', () => {
    expect(() =>
      parseServerEnv({ ...base, NODE_ENV: 'production', SUPABASE_URL: 'http://abc.supabase.co' }),
    ).toThrow(/SUPABASE_URL/);
    expect(() =>
      parseServerEnv({ ...base, NODE_ENV: 'production', APP_URL: 'http://app.example.com' }),
    ).toThrow(/APP_URL/);
    expect(
      parseServerEnv({ ...base, NODE_ENV: 'production', SUPABASE_URL: 'http://127.0.0.1:54321' })
        .isProduction,
    ).toBe(true);
  });

  it('rechaza protocolos que no son http(s)', () => {
    expect(() => parseServerEnv({ ...base, API_BASE_URL: 'file:///etc/passwd' })).toThrow(
      /API_BASE_URL/,
    );
  });
});
