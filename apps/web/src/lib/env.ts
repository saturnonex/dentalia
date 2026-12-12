/**
 * Configuración de servidor. Se lee en tiempo de ejecución (no en el build), de modo que
 * ningún valor queda incrustado en el JavaScript del navegador. Si falta algo, se lanza un
 * error que nombra las variables pero nunca sus valores.
 */
export interface ServerEnv {
  appUrl: string;
  apiBaseUrl: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
  isProduction: boolean;
}

const REQUIRED = ['APP_URL', 'API_BASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'] as const;

export class ConfigError extends Error {
  constructor(problems: string[]) {
    super(`Configuración inválida de la web: ${problems.join(', ')}`);
    this.name = 'ConfigError';
  }
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** En producción se exige https, salvo para hosts locales (pruebas e2e en la propia máquina). */
function isHttpUrl(value: string, requireHttps: boolean): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:') return true;
    if (url.protocol !== 'http:') return false;
    return !requireHttps || LOOPBACK_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const isProduction = source.NODE_ENV === 'production';
  const problems: string[] = [];
  for (const name of REQUIRED) {
    const value = source[name];
    if (value === undefined || value.trim() === '') problems.push(name);
  }
  if (problems.length > 0) throw new ConfigError(problems);

  const appUrl = (source.APP_URL ?? '').trim().replace(/\/+$/, '');
  const apiBaseUrl = (source.API_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const supabaseUrl = (source.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const supabasePublishableKey = (source.SUPABASE_PUBLISHABLE_KEY ?? '').trim();

  if (!isHttpUrl(appUrl, isProduction)) problems.push('APP_URL');
  if (!isHttpUrl(apiBaseUrl, false)) problems.push('API_BASE_URL');
  if (!isHttpUrl(supabaseUrl, isProduction)) problems.push('SUPABASE_URL');
  // Defensa contra un error de configuración grave: la clave secreta nunca debe llegar aquí.
  if (supabasePublishableKey.startsWith('sb_secret_')) {
    problems.push('SUPABASE_PUBLISHABLE_KEY (es una clave secreta; usa la publicable)');
  }
  if (problems.length > 0) throw new ConfigError(problems);

  return { appUrl, apiBaseUrl, supabaseUrl, supabasePublishableKey, isProduction };
}

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
