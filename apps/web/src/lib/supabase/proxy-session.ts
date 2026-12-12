import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { serverEnv } from '../env';
import { decideRoute } from '../routes';
import { sessionCookieOptions } from './cookie-options';

/**
 * Refresca la sesión de Supabase (getClaims verifica la firma del JWT) y aplica las reglas
 * de navegación. Las cookies renovadas se copian también en las redirecciones.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const env = serverEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions(env.isProduction),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // No ejecutar código entre la creación del cliente y getClaims (recomendación de Supabase).
  let authenticated: boolean;
  try {
    const { data, error } = await supabase.auth.getClaims();
    authenticated = error === null && data !== null;
  } catch {
    // Fallo de red al obtener el JWKS: se trata como sin sesión (fallo seguro). Las páginas
    // protegidas vuelven a comprobar la sesión por su cuenta.
    authenticated = false;
  }

  const decision = decideRoute(request.nextUrl.pathname, authenticated);
  if (decision.type === 'continue') return response;

  const redirect = NextResponse.redirect(new URL(decision.to, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}
