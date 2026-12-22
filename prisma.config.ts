// command: prisma-7-config-neon
import dotenv from 'dotenv';
import { defineConfig, env } from 'prisma/config';

dotenv.config({ path: '.env.local' });
dotenv.config();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Gunakan DATABASE_URL_UNPOOLED (direct connection) untuk Prisma CLI migrasi
    url: env('DATABASE_URL_UNPOOLED'),
  },
});
