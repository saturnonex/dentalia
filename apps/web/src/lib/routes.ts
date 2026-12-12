/** Reglas de navegación compartidas por el proxy y las Server Actions. */

export const HOME_PATH = '/dashboard';
export const LOGIN_PATH = '/login';
export const ONBOARDING_PATH = '/onboarding';

const PROTECTED_PREFIXES = ['/dashboard', '/onboarding'] as const;
const GUEST_ONLY_PREFIXES = ['/login', '/signup'] as const;
/** Únicos destinos aceptados en el parámetro `next` (evita redirecciones abiertas). */
const ALLOWED_NEXT_PREFIXES = PROTECTED_PREFIXES;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => matchesPrefix(pathname, p));
}

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PREFIXES.some((p) => matchesPrefix(pathname, p));
}

export type RouteDecision = { type: 'continue' } | { type: 'redirect'; to: string };

/**
 * Decide qué hacer con una petición según la sesión. El proxy no es la única barrera:
 * cada página protegida vuelve a verificar la sesión en el servidor.
 */
export function decideRoute(pathname: string, authenticated: boolean): RouteDecision {
  if (!authenticated && isProtectedPath(pathname)) {
    return { type: 'redirect', to: `${LOGIN_PATH}?next=${encodeURIComponent(pathname)}` };
  }
  if (authenticated && isGuestOnlyPath(pathname)) {
    return { type: 'redirect', to: HOME_PATH };
  }
  return { type: 'continue' };
}

/**
 * Devuelve una ruta interna segura para redirigir tras el login o la confirmación.
 * Rechaza URLs absolutas, `//host`, barras invertidas y rutas fuera de la lista permitida.
 */
export function safeNextPath(raw: string | null | undefined, fallback: string = HOME_PATH): string {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  let parsed: URL;
  try {
    parsed = new URL(raw, 'http://internal.invalid');
  } catch {
    return fallback;
  }
  if (parsed.origin !== 'http://internal.invalid') return fallback;
  if (!ALLOWED_NEXT_PREFIXES.some((p) => matchesPrefix(parsed.pathname, p))) return fallback;
  return parsed.pathname + parsed.search;
}
