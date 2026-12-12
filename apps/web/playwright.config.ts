import { defineConfig, devices } from '@playwright/test';

/**
 * E2E de la web contra la API real (apps/api compilada) y PostgreSQL real, con un servidor
 * de PRUEBAS que imita Supabase Auth (e2e/support/fake-supabase-auth.ts). No usa Supabase
 * real ni datos reales.
 *
 * Requisitos: `pnpm --filter @dentalia/api build`, `pnpm --filter @dentalia/web build` y
 * E2E_DATABASE_URL (rol dentalia_app_login, base de datos cuyo nombre termina en `_e2e`).
 */
const FAKE_AUTH_PORT = 54329;
const API_PORT = 3100;
const WEB_PORT = 3101;
const fakeSupabaseUrl = `http://127.0.0.1:${FAKE_AUTH_PORT}`;
const webUrl = `http://localhost:${WEB_PORT}`;

const databaseUrl = process.env.E2E_DATABASE_URL ?? '';
if (!/\/[A-Za-z0-9_]+_e2e(\?.*)?$/.test(databaseUrl)) {
  throw new Error('E2E_DATABASE_URL es obligatoria y su base de datos debe terminar en _e2e');
}

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: webUrl,
    trace: 'off',
    locale: 'es-ES',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(executablePath === undefined ? {} : { launchOptions: { executablePath } }),
      },
    },
  ],
  webServer: [
    {
      command: 'node --experimental-strip-types e2e/support/fake-supabase-auth.ts',
      url: `${fakeSupabaseUrl}/__test__/health`,
      env: { FAKE_SUPABASE_PORT: String(FAKE_AUTH_PORT) },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'node ../api/dist/main.js',
      url: `http://127.0.0.1:${API_PORT}/health`,
      env: {
        NODE_ENV: 'test',
        PORT: String(API_PORT),
        DATABASE_URL: databaseUrl,
        SUPABASE_URL: fakeSupabaseUrl,
        SUPABASE_JWT_AUDIENCE: 'authenticated',
        CORS_ALLOWED_ORIGINS: webUrl,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `pnpm exec next start --port ${WEB_PORT}`,
      url: `${webUrl}/login`,
      env: {
        NODE_ENV: 'production',
        APP_URL: webUrl,
        API_BASE_URL: `http://127.0.0.1:${API_PORT}`,
        SUPABASE_URL: fakeSupabaseUrl,
        SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_e2e_fake',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
