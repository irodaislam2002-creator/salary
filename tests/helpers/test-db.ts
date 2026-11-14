import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import * as schema from '../../src/server/db/schema';

/** Создаёт временную SQLite-БД с применёнными миграциями. */
export async function createTestDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'salary-test-'));
  const url = `file:${path.join(dir, 'test.db')}`;
  const client = createClient({ url });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
  return {
    db,
    client,
    url,
    cleanup: () => {
      client.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export async function insertUser(db: Awaited<ReturnType<typeof createTestDb>>['db'], id: string) {
  await db.insert(schema.user).values({
    id,
    name: id,
    email: `${id}@example.com`,
  });
}
