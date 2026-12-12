/**
 * Servidor de PRUEBAS que imita el subconjunto de Supabase Auth (GoTrue) que usa la web:
 * registro, confirmación por token_hash, login con contraseña, refresco, usuario, logout y
 * JWKS. Firma tokens ES256 con una clave efímera generada al arrancar, con la misma forma que
 * los de Supabase (iss = <url>/auth/v1, aud = role = authenticated).
 *
 * Solo para e2e locales y de CI. Escucha únicamente en 127.0.0.1 y no usa datos reales.
 * Expone /__test__/confirmation-token para leer el token del "email" de confirmación.
 */
import { createSign, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

const port = Number(process.env.FAKE_SUPABASE_PORT ?? '54329');
const baseUrl = `http://127.0.0.1:${port}`;
const issuer = `${baseUrl}/auth/v1`;
const ACCESS_TTL_SECONDS = 3600;

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const kid = randomUUID();
const jwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig' };

interface FakeUser {
  id: string;
  email: string;
  password: string;
  confirmedAt: string | null;
  confirmationToken: string | null;
  createdAt: string;
}

const usersByEmail = new Map<string, FakeUser>();
const refreshTokens = new Map<string, string>(); // refresh token → user id

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function signJwt(payload: Record<string, unknown>): string {
  const header = b64url(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid }));
  const body = b64url(JSON.stringify(payload));
  const signer = createSign('SHA256');
  signer.update(`${header}.${body}`);
  const signature = signer.sign({ key: privateKey, dsaEncoding: 'ieee-p1363' });
  return `${header}.${body}.${b64url(signature)}`;
}

function userJson(user: FakeUser) {
  return {
    id: user.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: user.email,
    email_confirmed_at: user.confirmedAt,
    confirmed_at: user.confirmedAt,
    created_at: user.createdAt,
    updated_at: user.createdAt,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    identities: [],
    is_anonymous: false,
  };
}

function session(user: FakeUser) {
  const now = Math.floor(Date.now() / 1000);
  const accessToken = signJwt({
    iss: issuer,
    aud: 'authenticated',
    sub: user.id,
    email: user.email,
    role: 'authenticated',
    is_anonymous: false,
    aal: 'aal1',
    session_id: randomUUID(),
    iat: now,
    exp: now + ACCESS_TTL_SECONDS,
  });
  const refreshToken = randomBytes(24).toString('hex');
  refreshTokens.set(refreshToken, user.id);
  return {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: ACCESS_TTL_SECONDS,
    expires_at: now + ACCESS_TTL_SECONDS,
    refresh_token: refreshToken,
    user: userJson(user),
  };
}

function send(res: ServerResponse, status: number, body?: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'X-Supabase-Api-Version': '2024-01-01',
  });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

function authError(res: ServerResponse, status: number, code: string, msg: string): void {
  send(res, status, { code, msg });
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  if (text === '') return {};
  const parsed: unknown = JSON.parse(text);
  return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function userFromBearer(req: IncomingMessage): FakeUser | undefined {
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
  const [, payload] = token.split('.');
  if (payload === undefined) return undefined;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
    };
    return claims.email === undefined ? undefined : usersByEmail.get(claims.email);
  } catch {
    return undefined;
  }
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', baseUrl);
  const path = url.pathname;

  if (req.method === 'GET' && path === '/auth/v1/.well-known/jwks.json') {
    send(res, 200, { keys: [jwk] });
    return;
  }

  if (req.method === 'GET' && path === '/auth/v1/settings') {
    send(res, 200, { external: { email: true }, disable_signup: false, mailer_autoconfirm: false });
    return;
  }

  if (req.method === 'POST' && path === '/auth/v1/signup') {
    const body = await readJson(req);
    const email = str(body.email).toLowerCase();
    const password = str(body.password);
    if (password.length < 6) {
      authError(res, 422, 'weak_password', 'Password should be at least 6 characters.');
      return;
    }
    const existing = usersByEmail.get(email);
    if (existing !== undefined) {
      // Como Supabase con confirmación activa: no revela que el email ya existe.
      send(res, 200, { ...userJson(existing), id: randomUUID(), identities: [] });
      return;
    }
    const user: FakeUser = {
      id: randomUUID(),
      email,
      password,
      confirmedAt: null,
      confirmationToken: randomBytes(16).toString('hex'),
      createdAt: new Date().toISOString(),
    };
    usersByEmail.set(email, user);
    send(res, 200, userJson(user));
    return;
  }

  if (req.method === 'POST' && path === '/auth/v1/verify') {
    const body = await readJson(req);
    const tokenHash = str(body.token_hash);
    const user = [...usersByEmail.values()].find(
      (u) => u.confirmationToken !== null && u.confirmationToken === tokenHash,
    );
    if (user === undefined || tokenHash === '') {
      authError(res, 403, 'otp_expired', 'Email link is invalid or has expired');
      return;
    }
    user.confirmationToken = null;
    user.confirmedAt = new Date().toISOString();
    send(res, 200, session(user));
    return;
  }

  if (req.method === 'POST' && path === '/auth/v1/token') {
    const grant = url.searchParams.get('grant_type');
    const body = await readJson(req);
    if (grant === 'password') {
      const user = usersByEmail.get(str(body.email).toLowerCase());
      if (user === undefined || user.password !== str(body.password)) {
        authError(res, 400, 'invalid_credentials', 'Invalid login credentials');
        return;
      }
      if (user.confirmedAt === null) {
        authError(res, 400, 'email_not_confirmed', 'Email not confirmed');
        return;
      }
      send(res, 200, session(user));
      return;
    }
    if (grant === 'refresh_token') {
      const userId = refreshTokens.get(str(body.refresh_token));
      const user = [...usersByEmail.values()].find((u) => u.id === userId);
      if (user === undefined) {
        authError(res, 400, 'refresh_token_not_found', 'Invalid Refresh Token');
        return;
      }
      send(res, 200, session(user));
      return;
    }
    authError(res, 400, 'validation_failed', 'Unsupported grant type');
    return;
  }

  if (req.method === 'GET' && path === '/auth/v1/user') {
    const user = userFromBearer(req);
    if (user === undefined) {
      authError(res, 401, 'bad_jwt', 'invalid JWT');
      return;
    }
    send(res, 200, userJson(user));
    return;
  }

  if (req.method === 'POST' && path === '/auth/v1/logout') {
    res.writeHead(204).end();
    return;
  }

  if (req.method === 'GET' && path === '/__test__/confirmation-token') {
    const user = usersByEmail.get((url.searchParams.get('email') ?? '').toLowerCase());
    send(res, user?.confirmationToken ? 200 : 404, { token_hash: user?.confirmationToken ?? null });
    return;
  }

  if (req.method === 'GET' && path === '/__test__/health') {
    send(res, 200, { ok: true });
    return;
  }

  authError(res, 404, 'not_found', 'Not found');
}

createServer((req, res) => {
  handle(req, res).catch(() => {
    send(res, 500, { code: 'unexpected_failure', msg: 'fake server error' });
  });
}).listen(port, '127.0.0.1', () => {
  process.stdout.write(`Fake Supabase Auth (solo pruebas) en ${baseUrl}\n`);
});
