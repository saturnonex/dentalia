import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// La CLI de Prisma (migraciones) usa el rol propietario del esquema.
// La API en ejecución NUNCA usa esta conexión: usa DATABASE_URL con el rol dentalia_app.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['MIGRATION_DATABASE_URL'],
  },
});
