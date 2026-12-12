import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables, NodeEnv } from './env.validation.js';

/** Acceso tipado a la configuración ya validada. */
@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService<EnvironmentVariables, true>) {}

  get nodeEnv(): NodeEnv {
    return this.config.get('NODE_ENV', { infer: true });
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get port(): number {
    return this.config.get('PORT', { infer: true });
  }

  get databaseUrl(): string {
    return this.config.get('DATABASE_URL', { infer: true });
  }

  get supabaseUrl(): string {
    return this.config.get('SUPABASE_URL', { infer: true }).replace(/\/+$/, '');
  }

  /** Emisor esperado en los tokens de Supabase Auth. */
  get supabaseIssuer(): string {
    return `${this.supabaseUrl}/auth/v1`;
  }

  get supabaseJwksUrl(): URL {
    return new URL(`${this.supabaseUrl}/auth/v1/.well-known/jwks.json`);
  }

  get supabaseAudience(): string {
    return this.config.get('SUPABASE_JWT_AUDIENCE', { infer: true });
  }

  get corsAllowedOrigins(): string[] {
    return this.config
      .get('CORS_ALLOWED_ORIGINS', { infer: true })
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
  }

  get auditIpHashSecret(): string | undefined {
    const value = this.config.get('AUDIT_IP_HASH_SECRET', { infer: true });
    return value !== undefined && value.length > 0 ? value : undefined;
  }
}
