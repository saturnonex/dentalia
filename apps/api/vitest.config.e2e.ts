import { defineConfig } from 'vitest/config';

// Pruebas contra PostgreSQL real (TEST_*_DATABASE_URL). Se ejecutan en serie porque
// comparten una base de datos que se vacía entre ficheros.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    setupFiles: ['reflect-metadata'],
    include: ['test/e2e/**/*.e2e-spec.ts'],
    fileParallelism: false,
    globalSetup: ['./test/helpers/global-setup.ts'],
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
