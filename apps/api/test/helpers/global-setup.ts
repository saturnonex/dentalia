import { execFileSync } from 'node:child_process';
import { getTestDatabaseUrls } from './test-env.js';

/** Aplica las migraciones versionadas a la base de datos de pruebas antes de la suite e2e. */
export default function globalSetup(): void {
  const { migrationUrl } = getTestDatabaseUrls();
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, MIGRATION_DATABASE_URL: migrationUrl },
    stdio: 'inherit',
  });
}
