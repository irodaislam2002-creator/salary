import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../helpers/test-db';

let t: Awaited<ReturnType<typeof createTestDb>>;
let auth: typeof import('../../src/lib/auth').auth;
let schema: typeof import('../../src/server/db/schema');

beforeAll(async () => {
  t = await createTestDb();
  // auth использует БД из env — направляем на временный файл до импорта
  process.env.TURSO_DATABASE_URL = t.url;
  process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret-123';
  process.env.BETTER_AUTH_URL = 'http://localhost:3000';
  ({ auth } = await import('../../src/lib/auth'));
  schema = await import('../../src/server/db/schema');
});
afterAll(() => t.cleanup());

describe('регистрация по email', () => {
  it('создаёт пользователя, настройки и стартовые категории', async () => {
    const res = await auth.api.signUpEmail({
      body: { name: 'Тест', email: 'a@example.com', password: 'password123' },
    });
    const userId = res.user.id;

    const settings = await t.db
      .select()
      .from(schema.userSettings)
      .where(eq(schema.userSettings.userId, userId));
    expect(settings).toHaveLength(1);
    const cats = await t.db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.userId, userId));
    expect(cats).toHaveLength(20);
  });

  it('повторная регистрация с тем же email отклоняется и не создаёт дублей', async () => {
    await expect(
      auth.api.signUpEmail({
        body: { name: 'Тест 2', email: 'a@example.com', password: 'password123' },
      }),
    ).rejects.toThrow();
    const cats = await t.db.select().from(schema.categories);
    expect(cats).toHaveLength(20);
  });
});
