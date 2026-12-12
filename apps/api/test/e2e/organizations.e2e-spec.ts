import {
  createActor,
  createTestApp,
  registerClinic,
  resetDatabase,
  type TestContext,
} from '../helpers/app.js';

describe('Organizations: registro y clínica activa', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    await resetDatabase();
    ctx = await createTestApp();
  });
  afterAll(async () => ctx.close());

  it('una clínica puede registrarse y el creador queda como OWNER', async () => {
    const owner = await createActor(ctx, 'owner');
    const res = await ctx
      .http()
      .post('/organizations')
      .set(owner.auth)
      .send({ name: 'TEST Clínica Sol' })
      .expect(201);
    expect(res.body).toMatchObject({ name: 'TEST Clínica Sol', role: 'OWNER', status: 'ACTIVE' });
    expect((res.body as { slug: string }).slug).toMatch(/^test-clinica-sol-[0-9a-f]{6}$/);

    const me = await ctx.http().get('/me').set(owner.auth).expect(200);
    expect((me.body as { organizations: unknown[] }).organizations).toEqual([
      expect.objectContaining({ organizationId: (res.body as { id: string }).id, role: 'OWNER' }),
    ]);
  });

  it('el registro queda en la auditoría de la clínica', async () => {
    const owner = await createActor(ctx, 'auditado');
    const orgId = await registerClinic(ctx, owner, 'Auditada');
    const logs = await ctx
      .http()
      .get('/audit-logs')
      .set(owner.auth)
      .set('X-Organization-Id', orgId)
      .expect(200);
    const actions = (logs.body as { items: { action: string }[] }).items.map((i) => i.action);
    expect(actions).toContain('organization.registered');
  });

  it('valida el cuerpo: nombre obligatorio y campos extra rechazados', async () => {
    const user = await createActor(ctx, 'validacion');
    await ctx.http().post('/organizations').set(user.auth).send({}).expect(400);
    await ctx.http().post('/organizations').set(user.auth).send({ name: ' ' }).expect(400);
    await ctx
      .http()
      .post('/organizations')
      .set(user.auth)
      .send({ name: 'TEST Inyección', id: '00000000-0000-4000-8000-000000000000' })
      .expect(400);
  });

  it('las rutas de clínica exigen X-Organization-Id válido', async () => {
    const user = await createActor(ctx, 'cabecera');
    await ctx.http().get('/organizations/current').set(user.auth).expect(400);
    await ctx
      .http()
      .get('/organizations/current')
      .set(user.auth)
      .set('X-Organization-Id', 'no-uuid')
      .expect(400);
  });

  it('OWNER puede leer y actualizar la clínica; el cambio se audita', async () => {
    const owner = await createActor(ctx, 'editor');
    const orgId = await registerClinic(ctx, owner, 'Editable');
    await ctx
      .http()
      .patch('/organizations/current')
      .set(owner.auth)
      .set('X-Organization-Id', orgId)
      .send({ name: 'TEST Editada' })
      .expect(200);
    const current = await ctx
      .http()
      .get('/organizations/current')
      .set(owner.auth)
      .set('X-Organization-Id', orgId)
      .expect(200);
    expect(current.body).toMatchObject({ id: orgId, name: 'TEST Editada' });

    const logs = await ctx
      .http()
      .get('/audit-logs')
      .set(owner.auth)
      .set('X-Organization-Id', orgId)
      .expect(200);
    expect((logs.body as { items: { action: string }[] }).items[0]?.action).toBe(
      'organization.updated',
    );
  });
});
