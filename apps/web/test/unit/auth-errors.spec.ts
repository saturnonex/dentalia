import { describe, expect, it } from 'vitest';
import { loginErrorMessage, signupErrorMessage } from '@/lib/auth-errors';
import { sessionCookieOptions } from '@/lib/supabase/cookie-options';

describe('loginErrorMessage', () => {
  it('no revela si el email existe', () => {
    expect(loginErrorMessage({ code: 'invalid_credentials', status: 400 })).toBe(
      'Email o contraseña incorrectos.',
    );
    expect(loginErrorMessage({ code: 'user_not_found', status: 400 })).toBe(
      'Email o contraseña incorrectos.',
    );
  });

  it('avisa de email sin confirmar, límite de intentos y servicio caído', () => {
    expect(loginErrorMessage({ code: 'email_not_confirmed' })).toMatch(/Confirma/);
    expect(loginErrorMessage({ status: 429 })).toMatch(/demasiados/);
    expect(loginErrorMessage({ name: 'AuthRetryableFetchError', status: 0 })).toMatch(/conectar/);
  });
});

describe('signupErrorMessage', () => {
  it('traduce errores conocidos y usa un mensaje genérico para el resto', () => {
    expect(signupErrorMessage({ code: 'weak_password' })).toMatch(/débil/);
    expect(signupErrorMessage({ code: 'over_email_send_rate_limit' })).toMatch(/demasiados/);
    expect(signupErrorMessage({ code: 'algo_raro' })).toMatch(/No se ha podido/);
  });
});

describe('sessionCookieOptions', () => {
  it('cookies httpOnly y SameSite=Lax; Secure en producción', () => {
    expect(sessionCookieOptions(true)).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });
    expect(sessionCookieOptions(false).secure).toBe(false);
  });
});
