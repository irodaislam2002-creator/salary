import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config({ path: '.env.local' });

const url = process.env.TURSO_DATABASE_URL || 'file:./local.db';
const isRemote = url.startsWith('libsql:') || url.startsWith('https:');

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dialect: isRemote ? 'turso' : 'sqlite',
  dbCredentials: isRemote ? { url, authToken: process.env.TURSO_AUTH_TOKEN } : { url },
});
