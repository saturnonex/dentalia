import type { CookieOptionsWithName } from '@supabase/ssr';

/**
 * La web nunca usa Supabase desde el navegador (todo pasa por el servidor), así que las
 * cookies de sesión pueden ser httpOnly: el JavaScript de la página no puede leer el token.
 */
export function sessionCookieOptions(isProduction: boolean): CookieOptionsWithName {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  };
}
