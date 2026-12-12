import pg from 'pg';
import {
  createActor,
  createTestApp,
  registerClinic,
  resetDatabase,
  type TestContext,
} from '../helpers/app.js';
import { getTestDatabaseUrls } from '../helpers/test-env.js';

/**
 * Pruebas de la segunda capa: RLS en PostgreSQL. Se conecta directamente con el mismo rol
 * que usa la API (dentalia_app vía su rol de login) y simula un fallo del código que
 * olvidara filtrar por organización.
 */
describe('Row Level Security (base de datos)', () => {
  let ctx: TestContext;
  let db: pg.Client;
  let orgA: string;
  let orgB: string;

  async function asTenant<T>(orgId: string | null, fn: () => Promise<T>): Promise<T> {
    await db.query('BEGIN');
    try {
      await db.query(`SELECT set_config('app.current_org_id', $1, true)`, [orgId ?? '']);
      return await fn();
    } finally {
      await db.query('ROLLBACK');
    }
  }

  beforeAll(async () => {
    await resetDatabase();
    ctx = await createTestApp();
    orgA = await registerClinic(ctx, await createActor(ctx, 'rls-a'), 'RLS A');
    orgB = await registerClinic(ctx, await createActor(ctx, 'rls-b'), 'RLS B');
    db = new pg.Client({ connectionString: getTestDatabaseUrls().appUrl });
    await db.connect();
  });
  afterAll(async () => {
    await db.end();
    await ctx.close();
  });

  it('el rol de la API no es superusuario, no tiene BYPASSRLS y no es dueño de las tablas', async () => {
    const roles = await db.query<{ rolname: string; rolsuper: boolean; rolbypassrls: boolean }>(
      `SELECT r.rolname, r.rolsuper, r.rolbypassrls FROM pg_roles r
       WHERE pg_has_role(current_user, r.oid, 'MEMBER')`,
    );
    expect(roles.rows.map((r) => r.rolname)).toContain('dentalia_app');
    for (const r of roles.rows) {
      expect(r.rolsuper).toBe(false);
      expect(r.rolbypassrls).toBe(false);
    }
    const owned = await db.query(
      `SELECT c.relname FROM pg_class c
       WHERE c.relname IN ('Organization','User','Membership','AuditLog')
         AND pg_has_role(current_user, c.relowner, 'MEMBER')`,
    );
    expect(owned.rowCount).toBe(0);
  });

  it('RLS está activado y forzado en todas las tablas de negocio', async () => {
    const res = await db.query<{
      relname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class
       WHERE relname IN ('Organization','User','Membership','AuditLog')`,
    );
    expect(res.rowCount).toBe(4);
    for (const row of res.rows) {
      expect(row.relrowsecurity).toBe(true);
      expect(row.relforcerowsecurity).toBe(true);
    }
  });

  it('sin contexto de clínica no se ve ninguna fila', async () => {
    await asTenant(null, async () => {
      for (const table of ['Organization', 'Membership', 'AuditLog', 'User']) {
        const res = await db.query(`SELECT 1 FROM "${table}"`);
        expect(res.rowCount).toBe(0);
      }
    });
  });

  it('con la clínica A, una consulta SIN filtro no devuelve datos de B', async () => {
    await asTenant(orgA, async () => {
      const orgs = await db.query<{ id: string }>('SELECT id FROM "Organization"');
      expect(orgs.rows.map((r) => r.id)).toEqual([orgA]);
      const members = await db.query<{ organizationId: string }>(
        'SELECT "organizationId" FROM "Membership"',
      );
      expect(new Set(members.rows.map((r) => r.organizationId))).toEqual(new Set([orgA]));
      const logs = await db.query<{ organizationId: string }>(
        'SELECT "organizationId" FROM "AuditLog"',
      );
      expect(logs.rows.every((r) => r.organizationId === orgA)).toBe(true);
    });
  });

  it('con la clínica A no se puede modificar ni insertar en B', async () => {
    await asTenant(orgA, async () => {
      const upd = await db.query(`UPDATE "Organization" SET name = 'TEST Hack' WHERE id = $1`, [
        orgB,
      ]);
      expect(upd.rowCount).toBe(0);
    });
    await asTenant(orgA, async () => {
      await expect(
        db.query(
          `INSERT INTO "AuditLog" (id, "organizationId", action, "entityType") VALUES (gen_random_uuid(), $1, 'x', 'y')`,
          [orgB],
        ),
      ).rejects.toThrow(/row-level security/);
    });
  });

  it('DELETE está denegado y AuditLog es de solo inserción', async () => {
    await asTenant(orgA, async () => {
      await expect(db.query('DELETE FROM "Membership"')).rejects.toThrow(/permission denied/);
    });
    await asTenant(orgA, async () => {
      await expect(db.query(`UPDATE "AuditLog" SET action = 'x'`)).rejects.toThrow(
        /permission denied/,
      );
    });
    await asTenant(orgA, async () => {
      await expect(db.query('DELETE FROM "AuditLog"')).rejects.toThrow(/permission denied/);
    });
  });

  it('el rol de la API no puede leer la tabla de migraciones ni desactivar RLS', async () => {
    await asTenant(orgA, async () => {
      await expect(db.query('SELECT 1 FROM "_prisma_migrations"')).rejects.toThrow(
        /permission denied/,
      );
    });
    await asTenant(orgA, async () => {
      await expect(
        db.query('ALTER TABLE "Organization" DISABLE ROW LEVEL SECURITY'),
      ).rejects.toThrow(/must be owner/);
    });
  });
});
