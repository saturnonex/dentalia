import { randomUUID } from 'node:crypto';
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type CryptoKey,
  type JWTVerifyGetKey,
} from 'jose';
import { TEST_AUDIENCE, TEST_ISSUER } from './test-env.js';

/**
 * Emisor de tokens de prueba que imita la forma de los tokens de Supabase Auth
 * (ES256, iss = <proyecto>/auth/v1, aud = authenticated, role = authenticated).
 * No usa Supabase real ni claves reales.
 */
export class TestTokenIssuer {
  private constructor(
    private readonly privateKey: CryptoKey,
    readonly jwks: JWTVerifyGetKey,
    private readonly kid: string,
  ) {}

  static async create(): Promise<TestTokenIssuer> {
    const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true });
    const kid = randomUUID();
    const jwk = { ...(await exportJWK(publicKey)), kid, alg: 'ES256', use: 'sig' };
    return new TestTokenIssuer(privateKey, createLocalJWKSet({ keys: [jwk] }), kid);
  }

  async sign(
    claims: { sub: string; email?: string } & Record<string, unknown>,
    options: { issuer?: string; audience?: string; expiresIn?: string | number; kid?: string } = {},
  ): Promise<string> {
    return new SignJWT({ role: 'authenticated', is_anonymous: false, ...claims })
      .setProtectedHeader({ alg: 'ES256', kid: options.kid ?? this.kid })
      .setIssuer(options.issuer ?? TEST_ISSUER)
      .setAudience(options.audience ?? TEST_AUDIENCE)
      .setSubject(claims.sub)
      .setIssuedAt()
      .setExpirationTime(options.expiresIn ?? '15m')
      .sign(this.privateKey);
  }
}

/** Usuario ficticio de pruebas (dominio reservado .test). */
export function fakeUser(label: string): { sub: string; email: string } {
  return { sub: randomUUID(), email: `${label}-${randomUUID().slice(0, 8)}@example.test` };
}
