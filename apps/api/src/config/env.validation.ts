import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export const NODE_ENVS = ['development', 'test', 'production'] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

export class EnvironmentVariables {
  @IsIn(NODE_ENVS)
  NODE_ENV: NodeEnv = 'development';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @IsString()
  @MinLength(1)
  DATABASE_URL!: string;

  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['https', 'http'] })
  SUPABASE_URL!: string;

  @IsString()
  @MinLength(1)
  SUPABASE_JWT_AUDIENCE = 'authenticated';

  @IsString()
  CORS_ALLOWED_ORIGINS = '';

  @IsOptional()
  @IsString()
  AUDIT_IP_HASH_SECRET?: string;
}

/**
 * Valida las variables de entorno al arrancar. Si falta algo o es inválido, la API no arranca.
 * Los mensajes de error nunca incluyen valores, solo nombres de variables.
 */
export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config, {
    exposeDefaultValues: true,
  });
  const errors = validateSync(env, { skipMissingProperties: false });
  const problems = errors.map((e) => e.property);

  if (env.NODE_ENV === 'production') {
    if (!env.SUPABASE_URL.startsWith('https://')) problems.push('SUPABASE_URL (https obligatorio)');
    if (
      env.AUDIT_IP_HASH_SECRET !== undefined &&
      env.AUDIT_IP_HASH_SECRET.length > 0 &&
      env.AUDIT_IP_HASH_SECRET.length < 32
    ) {
      problems.push('AUDIT_IP_HASH_SECRET (mínimo 32 caracteres)');
    }
  }

  if (problems.length > 0) {
    throw new Error(`Configuración inválida: ${[...new Set(problems)].join(', ')}`);
  }
  return env;
}
