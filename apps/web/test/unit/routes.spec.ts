import { describe, expect, it } from 'vitest';
import { decideRoute, isProtectedPath, safeNextPath } from '@/lib/routes';

describe('decideRoute', () => {
  it('manda al login a un anónimo que pide una ruta protegida, conservando el destino', () => {
    expect(decideRoute('/dashboard', false)).toEqual({
      type: 'redirect',
      to: '/login?next=%2Fdashboard',
    });
    expect(decideRoute('/onboarding', false).type).toBe('redirect');
  });

  it('deja pasar a un anónimo por login, registro y confirmación', () => {
    for (const path of [
      '/login',
      '/signup',
      '/signup/check-email',
      '/auth/confirm',
      '/auth/error',
    ]) {
      expect(decideRoute(path, false)).toEqual({ type: 'continue' });
    }
  });

  it('saca del login y del registro a quien ya tiene sesión', () => {
    expect(decideRoute('/login', true)).toEqual({ type: 'redirect', to: '/dashboard' });
    expect(decideRoute('/signup', true)).toEqual({ type: 'redirect', to: '/dashboard' });
    expect(decideRoute('/dashboard', true)).toEqual({ type: 'continue' });
  });

  it('no confunde prefijos parecidos', () => {
    expect(isProtectedPath('/dashboardx')).toBe(false);
    expect(isProtectedPath('/dashboard/settings')).toBe(true);
  });
});

describe('safeNextPath', () => {
  it.each([
    [null, '/dashboard'],
    ['', '/dashboard'],
    ['/onboarding', '/onboarding'],
    ['/dashboard?tab=1', '/dashboard?tab=1'],
    ['https://evil.example/dashboard', '/dashboard'],
    ['//evil.example/dashboard', '/dashboard'],
    ['/\\evil.example', '/dashboard'],
    ['/login', '/dashboard'],
    ['/dashboard/../login', '/dashboard'],
    ['javascript:alert(1)', '/dashboard'],
  ])('safeNextPath(%s) → %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it('usa el valor por defecto indicado', () => {
    expect(safeNextPath('https://evil.example', '/onboarding')).toBe('/onboarding');
  });
});
