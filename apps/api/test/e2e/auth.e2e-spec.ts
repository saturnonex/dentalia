import { createActor, createTestApp, resetDatabase, type TestContext } from '../helpers/app.js';
import { fakeUser } from '../helpers/auth.js';

describe('Autenticación (Supabase JWT)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    await resetDatabase();
    ctx = await createTestApp();
  });
  afterAll(async () => ctx.close());

  it('/health es público y comprueba la base de datos', async () => {
    await ctx.http().get('/health').expect(200, { status: 'ok', database: 'ok' });
  });

  it('rechaza peticiones sin token (401)', async () => {
    const res = await ctx.http().get('/me').expect(401);
    expect(res.body).toMatchObject({ statusCode: 401 });
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('rechaza tokens mal formados o con firma inválida (401)', async () => {
    await ctx.http().get('/me').set('Authorization', 'Bearer abc.def.ghi').expect(401);
    const token = await ctx.tokens.sign(fakeUser('x'));
    const tampered = token.slice(0, -4) + (token.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    await ctx.http().get('/me').set('Authorization', `Bearer ${tampered}`).expect(401);
  });

  it('un usuario puede iniciar sesión: el primer acceso crea el usuario local', async () => {
    const actor = await createActor(ctx, 'login');
    const first = await ctx.http().get('/me').set(actor.auth).expect(200);
    expect(first.body).toMatchObject({ email: actor.email, organizations: [] });

    const second = await ctx.http().get('/me').set(actor.auth).expect(200);
    expect((second.body as { id: string }).id).toBe((first.body as { id: string }).id);
  });

  it('peticiones simultáneas de un usuario nuevo no duplican el registro', async () => {
    const actor = await createActor(ctx, 'concurrente');
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => ctx.http().get('/me').set(actor.auth)),
    );
    const ids = new Set(responses.map((r) => (r.body as { id: string }).id));
    expect(responses.every((r) => r.status === 200)).toBe(true);
    expect(ids.size).toBe(1);
  });

  it('un token caducado devuelve 401', async () => {
    const expired = await ctx.tokens.sign(fakeUser('caducado'), {
      expiresIn: Math.floor(Date.now() / 1000) - 10,
    });
    await ctx.http().get('/me').set('Authorization', `Bearer ${expired}`).expect(401);
  });
});
