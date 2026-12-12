import 'dotenv/config';

/** Variables de pruebas. Nunca apuntan a producción: se exige una base de datos *_test. */
export function getTestDatabaseUrls(): { appUrl: string; migrationUrl: string } {
  const appUrl = process.env['TEST_DATABASE_URL'];
  const migrationUrl = process.env['TEST_MIGRATION_DATABASE_URL'];
  if (appUrl === undefined || migrationUrl === undefined) {
    throw new Error('Define TEST_DATABASE_URL y TEST_MIGRATION_DATABASE_URL (ver .env.example)');
  }
  for (const url of [appUrl, migrationUrl]) {
    const dbName = new URL(url).pathname.replace(/^\//, '');
    if (!dbName.endsWith('_test')) {
      throw new Error(
        'Las pruebas e2e solo se ejecutan contra bases de datos cuyo nombre termina en _test',
      );
    }
  }
  return { appUrl, migrationUrl };
}

export const TEST_SUPABASE_URL = 'https://test-project.supabase.co';
export const TEST_ISSUER = `${TEST_SUPABASE_URL}/auth/v1`;
export const TEST_AUDIENCE = 'authenticated';
