import {
  createActor,
  createTestApp,
  registerClinic,
  resetDatabase,
  type TestActor,
  type TestContext,
} from '../helpers/app.js';

/**
 * Pruebas de aislamiento multiempresa a nivel de API: un usuario de la clínica A
 * intenta acceder por todas las vías a la clínica B.
 */
describe('Aislamiento entre clínicas (API)', () => {
  let ctx: TestContext;
  let ownerA: TestActor;
  let ownerB: TestActor;
  let both: TestActor;
  let orgA: string;
  let orgB: string;
  let membershipB: string;

  const asOrg = (actor: TestActor, org: string) => ({ ...actor.auth, 'X-Organization-Id': org });

  beforeAll(async () => {
    await resetDatabase();
    ctx = await createTestApp();
    ownerA = await createActor(ctx, 'owner-a');
    ownerB = await createActor(ctx, 'owner-b');
    both = await createActor(ctx, 'ambas');
    await ctx.http().get('/me').set(both.auth).expect(200);
    orgA = await registerClinic(ctx, ownerA, 'Clínica A');
    orgB = await registerClinic(ctx, ownerB, 'Clínica B');

    const added = await ctx
      .http()
      .post('/memberships')
      .set(asOrg(ownerB, orgB))
      .send({ email: both.email, role: 'STAFF' })
      .expect(201);
    membershipB = (added.body as { id: string }).id;
    await ctx
      .http()
      .post('/memberships')
      .set(asOrg(ownerA, orgA))
      .send({ email: both.email, role: 'ADMIN' })
      .expect(201);
  });
  afterAll(async () => ctx.close());

  it.each([
    ['get', '/organizations/current'],
    ['patch', '/organizations/current'],
    ['get', '/memberships'],
    ['post', '/memberships'],
    ['get', '/audit-logs'],
  ] as const)('OWNER de A recibe 404 en %s %s con la cabecera de B', async (method, path) => {
    const body =
      method === 'patch' ? { name: 'TEST Hackeada' } : { email: ownerA.email, role: 'OWNER' };
    const req = ctx.http()[method](path).set(asOrg(ownerA, orgB));
    const res = method === 'get' ? await req : await req.send(body);
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain('Clínica B');
  });

  it('una clínica inexistente responde igual que una ajena (sin enumeración)', async () => {
    const res = await ctx
      .http()
      .get('/organizations/current')
      .set(asOrg(ownerA, '0b5c7a4e-9d8f-4a3b-8c2d-1e0f9a8b7c6d'))
      .expect(404);
    const foreign = await ctx
      .http()
      .get('/organizations/current')
      .set(asOrg(ownerA, orgB))
      .expect(404);
    expect(res.body.message).toBe(foreign.body.message);
  });

  it('no se puede modificar un miembro de B usando la clínica A como contexto', async () => {
    await ctx
      .http()
      .patch(`/memberships/${membershipB}`)
      .set(asOrg(ownerA, orgA))
      .send({ status: 'DISABLED' })
      .expect(404);
    const listB = await ctx.http().get('/memberships').set(asOrg(ownerB, orgB)).expect(200);
    const target = (listB.body as { id: string; status: string }[]).find(
      (m) => m.id === membershipB,
    );
    expect(target?.status).toBe('ACTIVE');
  });

  it('un organizationId en el cuerpo se rechaza y no cambia la clínica destino', async () => {
    await ctx
      .http()
      .post('/memberships')
      .set(asOrg(ownerA, orgA))
      .send({ email: ownerB.email, role: 'STAFF', organizationId: orgB })
      .expect(400);
  });

  it('cada clínica solo ve sus propios miembros y su auditoría', async () => {
    const membersA = await ctx.http().get('/memberships').set(asOrg(ownerA, orgA)).expect(200);
    const emailsA = (membersA.body as { user: { email: string } }[]).map((m) => m.user.email);
    expect(emailsA).not.toContain(ownerB.email);

    const logsA = await ctx.http().get('/audit-logs').set(asOrg(ownerA, orgA)).expect(200);
    const ids = (logsA.body as { items: { entityId: string | null }[] }).items.map(
      (i) => i.entityId,
    );
    expect(ids).not.toContain(orgB);
    expect(ids).not.toContain(membershipB);
  });

  it('un usuario en dos clínicas tiene un rol distinto en cada una y no las mezcla', async () => {
    const me = await ctx.http().get('/me').set(both.auth).expect(200);
    const orgs = (me.body as { organizations: { organizationId: string; role: string }[] })
      .organizations;
    expect(orgs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ organizationId: orgA, role: 'ADMIN' }),
        expect.objectContaining({ organizationId: orgB, role: 'STAFF' }),
      ]),
    );
    // ADMIN en A puede leer la auditoría de A; STAFF en B no puede leer la de B.
    await ctx.http().get('/audit-logs').set(asOrg(both, orgA)).expect(200);
    await ctx.http().get('/audit-logs').set(asOrg(both, orgB)).expect(403);
  });

  it('un usuario sin clínicas no accede a ninguna', async () => {
    const outsider = await createActor(ctx, 'externo');
    await ctx.http().get('/memberships').set(asOrg(outsider, orgA)).expect(404);
    await ctx.http().get('/memberships').set(asOrg(outsider, orgB)).expect(404);
  });
});
