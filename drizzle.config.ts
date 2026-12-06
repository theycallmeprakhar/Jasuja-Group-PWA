import { defineConfig } from 'drizzle-kit';

// `generate` is schema-only and does not need a live database. Migration commands
// override this placeholder through DATABASE_URL_UNPOOLED or DATABASE_URL.
const connectionString =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.DATABASE_URL ??
  'postgresql://migration:unused@localhost:5432/jasuja';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: connectionString },
  strict: true,
  verbose: true,
});

