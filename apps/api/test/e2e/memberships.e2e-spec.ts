import {
  createActor,
  createTestApp,
  registerClinic,
  resetDatabase,
  type TestActor,
  type TestContext,
} from '../helpers/app.js';

interface MembershipBody {
  id: string;
  role: string;
  status: string;
  user: { id: string; email: string };
}

describe('Memberships y roles', () => {
  let ctx: TestContext;
  let owner: TestActor;
  let admin: TestActor;
  let staff: TestActor;
  let orgId: string;
  const byEmail = new Map<string, MembershipBody>();

  const asOrg = (actor: TestActor) => ({ ...actor.auth, 'X-Organization-Id': orgId });

  beforeAll(async () => {
    await resetDatabase();
    ctx = await createTestApp();
    owner = await createActor(ctx, 'owner');
    admin = await createActor(ctx, 'admin');
    staff = await createActor(ctx, 'staff');
    // Los usuarios deben haber iniciado sesión al menos una vez para poder ser añadidos.
    await ctx.http().get('/me').set(admin.auth).expect(200);
    await ctx.http().get('/me').set(staff.auth).expect(200);
    orgId = await registerClinic(ctx, owner, 'Equipo');
  });
  afterAll(async () => ctx.close());

  it('OWNER añade un ADMIN y ADMIN añade un STAFF', async () => {
    const a = await ctx
      .http()
      .post('/memberships')
      .set(asOrg(owner))
      .send({ email: admin.email, role: 'ADMIN' })
      .expect(201);
    byEmail.set(admin.email, a.body as MembershipBody);
    const s = await ctx
      .http()
      .post('/memberships')
      .set(asOrg(admin))
      .send({ email: staff.email, role: 'STAFF' })
      .expect(201);
    byEmail.set(staff.email, s.body as MembershipBody);

    const list = await ctx.http().get('/memberships').set(asOrg(staff)).expect(200);
    expect((list.body as MembershipBody[]).map((m) => m.role).sort()).toEqual([
      'ADMIN',
      'OWNER',
      'STAFF',
    ]);
  });

  it('un usuario puede pertenecer a la organización y verla en /me', async () => {
    const me = await ctx.http().get('/me').set(staff.auth).expect(200);
    expect((me.body as { organizations: unknown[] }).organizations).toEqual([
      expect.objectContaining({ organizationId: orgId, role: 'STAFF' }),
    ]);
  });

  it('aplica los roles mínimos (403)', async () => {
    await ctx
      .http()
      .post('/memberships')
      .set(asOrg(staff))
      .send({ email: owner.email, role: 'STAFF' })
      .expect(403);
    await ctx
      .http()
      .patch('/organizations/current')
      .set(asOrg(staff))
      .send({ name: 'TEST X' })
      .expect(403);
    await ctx.http().get('/audit-logs').set(asOrg(staff)).expect(403);
    await ctx
      .http()
      .patch(`/memberships/${byEmail.get(staff.email)!.id}`)
      .set(asOrg(admin))
      .send({ role: 'ADMIN' })
      .expect(403);
  });

  it('ADMIN no puede asignar el rol OWNER', async () => {
    const extra = await createActor(ctx, 'extra');
    await ctx.http().get('/me').set(extra.auth).expect(200);
    await ctx
      .http()
      .post('/memberships')
      .set(asOrg(admin))
      .send({ email: extra.email, role: 'OWNER' })
      .expect(403);
  });

  it('email desconocido (404) y miembro duplicado (409)', async () => {
    await ctx
      .http()
      .post('/memberships')
      .set(asOrg(owner))
      .send({ email: 'nadie@example.test', role: 'STAFF' })
      .expect(404);
    await ctx
      .http()
      .post('/memberships')
      .set(asOrg(owner))
      .send({ email: staff.email, role: 'STAFF' })
      .expect(409);
  });

  it('la clínica no puede quedarse sin OWNER activo (409)', async () => {
    const list = await ctx.http().get('/memberships').set(asOrg(owner)).expect(200);
    const ownerMembership = (list.body as MembershipBody[]).find((m) => m.role === 'OWNER')!;
    await ctx
      .http()
      .patch(`/memberships/${ownerMembership.id}`)
      .set(asOrg(owner))
      .send({ role: 'ADMIN' })
      .expect(409);
    await ctx
      .http()
      .patch(`/memberships/${ownerMembership.id}`)
      .set(asOrg(owner))
      .send({ status: 'DISABLED' })
      .expect(409);
  });

  it('un miembro desactivado pierde el acceso (404) y la operación se audita', async () => {
    const staffMembership = byEmail.get(staff.email)!;
    await ctx
      .http()
      .patch(`/memberships/${staffMembership.id}`)
      .set(asOrg(owner))
      .send({ status: 'DISABLED' })
      .expect(200);
    await ctx.http().get('/organizations/current').set(asOrg(staff)).expect(404);
    const me = await ctx.http().get('/me').set(staff.auth).expect(200);
    expect((me.body as { organizations: unknown[] }).organizations).toEqual([]);

    const logs = await ctx.http().get('/audit-logs').set(asOrg(owner)).expect(200);
    const items = (logs.body as { items: { action: string; metadata: Record<string, unknown> }[] })
      .items;
    expect(items.map((i) => i.action)).toEqual(
      expect.arrayContaining([
        'organization.registered',
        'membership.created',
        'membership.updated',
      ]),
    );
    const update = items.find((i) => i.action === 'membership.updated')!;
    expect(update.metadata).toMatchObject({ fromStatus: 'ACTIVE', toStatus: 'DISABLED' });
    // La auditoría no guarda emails.
    expect(JSON.stringify(items)).not.toContain('@example.test');
  });

  it('pagina la auditoría con cursor', async () => {
    const first = await ctx.http().get('/audit-logs?limit=2').set(asOrg(owner)).expect(200);
    const body = first.body as { items: { id: string }[]; nextCursor: string | null };
    expect(body.items).toHaveLength(2);
    expect(body.nextCursor).not.toBeNull();
    const second = await ctx
      .http()
      .get(`/audit-logs?limit=2&cursor=${body.nextCursor!}`)
      .set(asOrg(owner))
      .expect(200);
    const ids = (second.body as { items: { id: string }[] }).items.map((i) => i.id);
    expect(ids).not.toContain(body.items[0]!.id);
    await ctx.http().get('/audit-logs?limit=1000').set(asOrg(owner)).expect(400);
  });
});
