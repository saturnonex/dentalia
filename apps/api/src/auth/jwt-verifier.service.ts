import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { errors, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { AppConfig } from '../config/app-config.js';
import type { AuthPrincipal } from '../common/request-context.js';

/** Token de inyección para el resolvedor de claves (JWKS remoto en producción, local en pruebas). */
export const JWT_KEY_RESOLVER = Symbol('JWT_KEY_RESOLVER');

const ALLOWED_ALGORITHMS = ['ES256', 'RS256'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Verifica tokens de acceso de Supabase Auth firmados con claves asimétricas (JWKS).
 * Comprueba firma, algoritmo, emisor, audiencia y caducidad. No acepta HS256.
 * Referencia: https://supabase.com/docs/guides/auth/jwts
 */
@Injectable()
export class JwtVerifierService {
  constructor(
    private readonly config: AppConfig,
    @Inject(JWT_KEY_RESOLVER) private readonly keyResolver: JWTVerifyGetKey,
  ) {}

  async verify(token: string): Promise<AuthPrincipal> {
    let payload: Record<string, unknown>;
    try {
      const result = await jwtVerify(token, this.keyResolver, {
        algorithms: ALLOWED_ALGORITHMS,
        issuer: this.config.supabaseIssuer,
        audience: this.config.supabaseAudience,
        requiredClaims: ['sub', 'exp', 'iat'],
      });
      payload = result.payload;
    } catch (error: unknown) {
      if (error instanceof errors.JOSEError) {
        throw new UnauthorizedException('Token inválido o caducado');
      }
      throw error;
    }

    const { sub, email, role, is_anonymous: isAnonymous } = payload;
    if (typeof sub !== 'string' || !UUID_RE.test(sub)) {
      throw new UnauthorizedException('Token inválido o caducado');
    }
    if (role !== 'authenticated' || isAnonymous === true) {
      throw new UnauthorizedException('Sesión no permitida');
    }
    if (typeof email !== 'string' || email.length === 0 || email.length > 254) {
      throw new UnauthorizedException('La cuenta necesita un email verificado');
    }
    return { authUid: sub.toLowerCase(), email: email.toLowerCase() };
  }
}
