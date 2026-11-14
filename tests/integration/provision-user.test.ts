import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { categoryNameKey } from '../../src/lib/category-name';
import { provisionUser } from '../../src/server/db/provision-user';
import { categories, transactions, userSettings } from '../../src/server/db/schema';
import { DEFAULT_CATEGORIES } from '../../src/server/db/seed-categories';
import { createTestDb, insertUser } from '../helpers/test-db';

let t: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  t = await createTestDb();
});
afterAll(() => t.cleanup());

describe('provisionUser', () => {
  it('создаёт настройки (UZS по умолчанию) и стартовые категории', async () => {
    await insertUser(t.db, 'u1');
    await provisionUser(t.db, 'u1');

    const [settings] = await t.db.select().from(userSettings).where(eq(userSettings.userId, 'u1'));
    expect(settings.currency).toBe('UZS');

    const cats = await t.db.select().from(categories).where(eq(categories.userId, 'u1'));
    expect(cats).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(cats.filter((c) => c.type === 'expense')).toHaveLength(13);
    expect(cats.filter((c) => c.type === 'income')).toHaveLength(7);
  });

  it('идемпотентна: повторный вызов не создаёт дублей', async () => {
    await provisionUser(t.db, 'u1');
    await provisionUser(t.db, 'u1');
    const cats = await t.db.select().from(categories).where(eq(categories.userId, 'u1'));
    expect(cats).toHaveLength(DEFAULT_CATEGORIES.length);
    const settings = await t.db.select().from(userSettings).where(eq(userSettings.userId, 'u1'));
    expect(settings).toHaveLength(1);
  });
});

describe('изоляция пользователей и ограничения БД', () => {
  it('у каждого пользователя свой набор категорий', async () => {
    await insertUser(t.db, 'u2');
    await provisionUser(t.db, 'u2');
    const c1 = await t.db.select().from(categories).where(eq(categories.userId, 'u1'));
    const c2 = await t.db.select().from(categories).where(eq(categories.userId, 'u2'));
    expect(c1.every((c) => c.userId === 'u1')).toBe(true);
    expect(c2.every((c) => c.userId === 'u2')).toBe(true);
    const ids1 = new Set(c1.map((c) => c.id));
    expect(c2.some((c) => ids1.has(c.id))).toBe(false);
  });

  it('имя категории уникально в рамках (пользователь, тип) без учёта регистра', async () => {
    await expect(
      t.db.insert(categories).values({
        userId: 'u1',
        type: 'expense',
        name: 'продукты',
        nameKey: categoryNameKey('продукты'),
        icon: 'x',
        color: '#000000',
      }),
    ).rejects.toThrow();
    // то же имя другого типа — допустимо
    await expect(
      t.db.insert(categories).values({
        userId: 'u1',
        type: 'income',
        name: 'Продукты',
        nameKey: categoryNameKey('Продукты'),
        icon: 'x',
        color: '#000000',
      }),
    ).resolves.toBeDefined();
  });

  it('сумма транзакции должна быть > 0, валюта — UZS или USD', async () => {
    const [cat] = await t.db.select().from(categories).where(eq(categories.userId, 'u1')).limit(1);
    await expect(
      t.db.insert(transactions).values({
        userId: 'u1',
        categoryId: cat.id,
        type: cat.type,
        amountMinor: 0,
        occurredOn: '2026-11-14',
      }),
    ).rejects.toThrow();
    await expect(
      t.client.execute("update user_settings set currency = 'RUB' where user_id = 'u1'"),
    ).rejects.toThrow();
  });

  it('категорию с транзакциями нельзя удалить (RESTRICT), удаление пользователя каскадно чистит данные', async () => {
    await t.client.execute('PRAGMA foreign_keys = ON');
    const [cat] = await t.db.select().from(categories).where(eq(categories.userId, 'u2')).limit(1);
    await t.db.insert(transactions).values({
      userId: 'u2',
      categoryId: cat.id,
      type: cat.type,
      amountMinor: 150000,
      occurredOn: '2026-11-14',
    });
    await expect(t.db.delete(categories).where(eq(categories.id, cat.id))).rejects.toThrow();

    await t.client.execute("delete from user where id = 'u2'");
    expect(await t.db.select().from(categories).where(eq(categories.userId, 'u2'))).toHaveLength(0);
    expect(
      await t.db.select().from(transactions).where(eq(transactions.userId, 'u2')),
    ).toHaveLength(0);
  });
});
