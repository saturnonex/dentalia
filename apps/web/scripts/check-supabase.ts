/**
 * Comprueba que el proyecto Supabase configurado sirve para Dental AI, sin crear usuarios ni
 * imprimir claves. Uso: `pnpm --filter @dentalia/web check:supabase` (lee .env.local si existe
 * o las variables de entorno SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY).
 *
 * Endpoints usados (públicos de Supabase Auth):
 *   GET <url>/auth/v1/.well-known/jwks.json   claves públicas de firma
 *   GET <url>/auth/v1/settings                configuración pública del proyecto (con apikey)
 */
export {};

const url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const key = (process.env.SUPABASE_PUBLISHABLE_KEY ?? '').trim();

let failures = 0;
function ok(message: string): void {
  process.stdout.write(`  OK    ${message}\n`);
}
function fail(message: string): void {
  failures += 1;
  process.stdout.write(`  FALLO ${message}\n`);
}
function warn(message: string): void {
  process.stdout.write(`  AVISO ${message}\n`);
}

async function getJson(path: string, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(`${url}${path}`, { headers, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function main(): Promise<void> {
  process.stdout.write('Comprobando el proyecto Supabase de pruebas\n');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) {
    fail('SUPABASE_URL debe tener la forma https://<ref>.supabase.co');
  }
  if (key === '') fail('Falta SUPABASE_PUBLISHABLE_KEY');
  if (key.startsWith('sb_secret_'))
    fail('SUPABASE_PUBLISHABLE_KEY es una clave SECRETA: usa la publicable');
  if (failures > 0) return;

  try {
    const jwks = (await getJson('/auth/v1/.well-known/jwks.json')) as { keys?: { alg?: string }[] };
    const algs = (jwks.keys ?? []).map((k) => k.alg ?? '?');
    if (algs.some((a) => a === 'ES256' || a === 'RS256')) {
      ok(`JWT Signing Keys asimétricas activas (${algs.join(', ')})`);
    } else {
      fail(
        'El proyecto no publica claves ES256/RS256: activa JWT Signing Keys (Project Settings → JWT Keys)',
      );
    }
  } catch (error) {
    fail(`No se pudo leer el JWKS (${error instanceof Error ? error.message : 'error'})`);
  }

  try {
    const settings = (await getJson('/auth/v1/settings', { apikey: key })) as {
      external?: { email?: boolean };
      disable_signup?: boolean;
      mailer_autoconfirm?: boolean;
    };
    ok('La clave publicable es válida');
    if (settings.external?.email === true) ok('Proveedor email/contraseña activo');
    else fail('Activa el proveedor Email en Authentication → Sign In / Providers');
    if (settings.disable_signup === true)
      fail('Los registros están desactivados (Allow new users to sign up)');
    else ok('Registros de usuarios permitidos');
    if (settings.mailer_autoconfirm === true) {
      warn('La confirmación de email está DESACTIVADA; recomendada activarla (Confirm email)');
    } else {
      ok('Confirmación de email activa');
    }
  } catch (error) {
    fail(
      `No se pudo leer la configuración de Auth (${error instanceof Error ? error.message : 'error'}); revisa la clave publicable`,
    );
  }
}

await main();
process.stdout.write(
  failures === 0 ? 'Resultado: correcto\n' : `Resultado: ${failures} problema(s)\n`,
);
process.exitCode = failures === 0 ? 0 : 1;
