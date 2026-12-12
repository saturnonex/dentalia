import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import request from 'supertest';
import { TestTokenIssuer, fakeUser } from './auth.js';
import { getTestDatabaseUrls, TEST_AUDIENCE, TEST_SUPABASE_URL } from './test-env.js';

export interface TestContext {
  app: INestApplication;
  tokens: TestTokenIssuer;
  http: () => ReturnType<typeof request>;
  close: () => Promise<void>;
}

/**
 * Arranca la aplicación real (mismos módulos, guards y pipes) contra la base de datos de
 * pruebas, conectada con el rol dentalia_app (RLS activo). Solo se sustituye el JWKS remoto
 * de Supabase por un JWKS local de pruebas.
 */
export async function createTestApp(): Promise<TestContext> {
  const { appUrl } = getTestDatabaseUrls();
  process.env['NODE_ENV'] = 'test';
  process.env['DATABASE_URL'] = appUrl;
  process.env['SUPABASE_URL'] = TEST_SUPABASE_URL;
  process.env['SUPABASE_JWT_AUDIENCE'] = TEST_AUDIENCE;
  process.env['CORS_ALLOWED_ORIGINS'] = 'http://localhost:3001';

  // Importación dinámica: ConfigModule.forRoot lee process.env al cargar el módulo.
  const { AppModule } = await import('../../src/app.module.js');
  const { setupApp } = await import('../../src/app.setup.js');
  const { JWT_KEY_RESOLVER } = await import('../../src/auth/jwt-verifier.service.js');

  const tokens = await TestTokenIssuer.create();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(JWT_KEY_RESOLVER)
    .useValue(tokens.jwks)
    .compile();

  const app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();

  return {
    app,
    tokens,
    http: () => request(app.getHttpServer() as Server),
    close: () => app.close(),
  };
}

/** Vacía las tablas con el rol propietario (TRUNCATE no está sujeto a RLS). */
export async function resetDatabase(): Promise<void> {
  const { migrationUrl } = getTestDatabaseUrls();
  const client = new pg.Client({ connectionString: migrationUrl });
  await client.connect();
  try {
    await client.query('TRUNCATE "AuditLog", "Membership", "Organization", "User" CASCADE');
  } finally {
    await client.end();
  }
}

export interface TestActor {
  sub: string;
  email: string;
  token: string;
  auth: { Authorization: string };
}

export async function createActor(ctx: TestContext, label: string): Promise<TestActor> {
  const user = fakeUser(label);
  const token = await ctx.tokens.sign(user);
  return { ...user, token, auth: { Authorization: `Bearer ${token}` } };
}

/** Registra una clínica de prueba (nombre marcado con TEST) y devuelve su id. */
export async function registerClinic(
  ctx: TestContext,
  actor: TestActor,
  name: string,
): Promise<string> {
  const res = await ctx
    .http()
    .post('/organizations')
    .set(actor.auth)
    .send({ name: `TEST ${name}` });
  if (res.status !== 201) throw new Error(`Registro de clínica falló: ${res.status}`);
  return (res.body as { id: string }).id;
}
