import { createClient, type Client } from "@libsql/client";

/**
 * Turso (libSQL). Если TURSO_DATABASE_URL не задан — локальный файл ./local.db,
 * чтобы приложение можно было запустить без аккаунта Turso.
 */
const globalForDb = globalThis as unknown as {
  __db?: Client;
  __dbReady?: Promise<void>;
};

function getClient(): Client {
  if (!globalForDb.__db) {
    globalForDb.__db = createClient({
      url: process.env.TURSO_DATABASE_URL || "file:local.db",
      authToken: process.env.TURSO_AUTH_TOKEN || undefined,
    });
  }
  return globalForDb.__db;
}

async function migrate(db: Client) {
  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        quadrant TEXT NOT NULL CHECK (quadrant IN ('q1','q2','q3','q4')),
        priority_reason TEXT NOT NULL DEFAULT '',
        deadline TEXT,
        done INTEGER NOT NULL DEFAULT 0,
        created_day TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE TABLE IF NOT EXISTS subtasks (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL,
        title TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0,
        position INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id)`,
    ],
    "write",
  );
}

/** Возвращает клиент с гарантированно созданной схемой. */
export async function db(): Promise<Client> {
  const client = getClient();
  if (!globalForDb.__dbReady) {
    globalForDb.__dbReady = migrate(client).catch((e) => {
      globalForDb.__dbReady = undefined; // дать шанс повторить
      throw e;
    });
  }
  await globalForDb.__dbReady;
  return client;
}
