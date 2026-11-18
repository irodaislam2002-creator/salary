import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../helpers/test-db';

let t: Awaited<ReturnType<typeof createTestDb>>;
let auth: typeof import('../../src/lib/auth').auth;
let schema: typeof import('../../src/server/db/schema');

beforeAll(async () => {
  t = await createTestDb();
  process.env.TURSO_DATABASE_URL = t.url;
  process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret-123';
  process.env.BETTER_AUTH_URL = 'http://localhost:3000';
  ({ auth } = await import('../../src/lib/auth'));
  schema = await import('../../src/server/db/schema');
});
afterAll(() => t.cleanup());

/** Cookie-заголовок из ответа sign-in (returnHeaders). */
async function login(email: string, password: string) {
  const res = await auth.api.signInEmail({ body: { email, password }, returnHeaders: true });
  const setCookie = res.headers.get('set-cookie') ?? '';
  const cookie = setCookie
    .split(/,(?=\s*[\w.-]+=)/)
    .map((c) => c.split(';')[0].trim())
    .join('; ');
  return new Headers({ cookie });
}

async function seedTransaction(userId: string) {
  const [cat] = await t.db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.userId, userId))
    .limit(1);
  await t.db.insert(schema.transactions).values({
    userId,
    categoryId: cat.id,
    type: cat.type,
    amountMinor: 1000,
    occurredOn: '2026-11-01',
  });
}

describe('аккаунт', () => {
  it('удаление: неверный пароль ничего не удаляет, верный удаляет только данные пользователя', async () => {
    const a = await auth.api.signUpEmail({
      body: { name: 'A', email: 'a@example.com', password: 'password123' },
    });
    const b = await auth.api.signUpEmail({
      body: { name: 'B', email: 'b@example.com', password: 'password123' },
    });
    await seedTransaction(a.user.id);
    await seedTransaction(b.user.id);
    const headers = await login('a@example.com', 'password123');

    await expect(
      auth.api.deleteUser({ body: { password: 'wrong-password' }, headers }),
    ).rejects.toThrow();
    const stillThere = await t.db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, a.user.id));
    expect(stillThere).toHaveLength(1);

    await auth.api.deleteUser({ body: { password: 'password123' }, headers });

    for (const table of [schema.transactions, schema.categories, schema.userSettings] as const) {
      const rows = await t.db.select().from(table).where(eq(table.userId, a.user.id));
      expect(rows).toHaveLength(0);
    }
    const users = await t.db.select().from(schema.user).where(eq(schema.user.id, a.user.id));
    expect(users).toHaveLength(0);

    // данные второго пользователя нетронуты
    const bTx = await t.db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, b.user.id));
    expect(bTx).toHaveLength(1);
    const bCats = await t.db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.userId, b.user.id));
    expect(bCats).toHaveLength(20);
  });

  it('смена пароля: со старым паролем войти нельзя, с новым — можно', async () => {
    await auth.api.signUpEmail({
      body: { name: 'C', email: 'c@example.com', password: 'password123' },
    });
    const headers = await login('c@example.com', 'password123');
    await expect(
      auth.api.changePassword({
        body: { currentPassword: 'nope-nope', newPassword: 'newpassword456' },
        headers,
      }),
    ).rejects.toThrow();
    await auth.api.changePassword({
      body: {
        currentPassword: 'password123',
        newPassword: 'newpassword456',
        revokeOtherSessions: true,
      },
      headers,
    });
    await expect(login('c@example.com', 'password123')).rejects.toThrow();
    await expect(login('c@example.com', 'newpassword456')).resolves.toBeInstanceOf(Headers);
  });
});
