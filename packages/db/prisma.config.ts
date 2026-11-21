import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

// Единый .env лежит в корне монорепозитория; локальный packages/db/.env имеет приоритет.
config({ path: '.env' });
config({ path: '../../.env' });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
