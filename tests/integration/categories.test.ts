import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { categories, transactions } from '../../src/server/db/schema';
import {
  createCategory,
  deleteCategory,
  listCategories,
  setArchived,
  updateCategory,
} from '../../src/server/services/categories';
import { createTestDb, insertUser } from '../helpers/test-db';

type T = Awaited<ReturnType<typeof createTestDb>>;
let t: T;

const base = { icon: 'tag', color: '#10B981' };

async function addTx(
  userId: string,
  categoryId: string,
  type: 'income' | 'expense',
  amount = 1000,
) {
  await t.db.insert(transactions).values({
    userId,
    categoryId,
    type,
    amountMinor: amount,
    occurredOn: '2026-11-10',
  });
}

beforeAll(async () => {
  t = await createTestDb();
  await insertUser(t.db, 'u1');
  await insertUser(t.db, 'u2');
});
afterAll(() => t.cleanup());

describe('categories service', () => {
  it('имя уникально без учёта регистра (в т.ч. кириллицы) в рамках типа', async () => {
    const a = await createCategory(t.db, 'u1', { type: 'expense', name: 'Продукты', ...base });
    expect(a.ok).toBe(true);
    const b = await createCategory(t.db, 'u1', { type: 'expense', name: '  продукты ', ...base });
    expect(b.ok).toBe(false);
    // тот же текст в другом типе — можно
    const c = await createCategory(t.db, 'u1', { type: 'income', name: 'Продукты', ...base });
    expect(c.ok).toBe(true);
    // и у другого пользователя — можно
    const d = await createCategory(t.db, 'u2', { type: 'expense', name: 'Продукты', ...base });
    expect(d.ok).toBe(true);
  });

  it('переименование в занятое имя отклоняется', async () => {
    const x = await createCategory(t.db, 'u1', { type: 'expense', name: 'Кафе', ...base });
    const y = await createCategory(t.db, 'u1', { type: 'expense', name: 'Такси', ...base });
    if (!x.ok || !y.ok) throw new Error('setup');
    const res = await updateCategory(t.db, 'u1', { id: y.data.id, name: 'кафе' });
    expect(res.ok).toBe(false);
    const same = await updateCategory(t.db, 'u1', { id: y.data.id, name: 'ТАКСИ' });
    expect(same.ok).toBe(true);
  });

  it('тип нельзя менять при наличии транзакций, без них — можно', async () => {
    const withTx = await createCategory(t.db, 'u1', {
      type: 'expense',
      name: 'Со сделками',
      ...base,
    });
    const empty = await createCategory(t.db, 'u1', { type: 'expense', name: 'Пустая', ...base });
    if (!withTx.ok || !empty.ok) throw new Error('setup');
    await addTx('u1', withTx.data.id, 'expense');
    expect((await updateCategory(t.db, 'u1', { id: withTx.data.id, type: 'income' })).ok).toBe(
      false,
    );
    expect((await updateCategory(t.db, 'u1', { id: empty.data.id, type: 'income' })).ok).toBe(true);
  });

  it('удаление с операциями требует reassignTo; перенос и удаление — атомарно', async () => {
    const src = await createCategory(t.db, 'u1', { type: 'expense', name: 'Источник', ...base });
    const dst = await createCategory(t.db, 'u1', { type: 'expense', name: 'Цель', ...base });
    const wrongType = await createCategory(t.db, 'u1', {
      type: 'income',
      name: 'Доход-цель',
      ...base,
    });
    if (!src.ok || !dst.ok || !wrongType.ok) throw new Error('setup');
    await addTx('u1', src.data.id, 'expense');
    await addTx('u1', src.data.id, 'expense');

    expect((await deleteCategory(t.db, 'u1', { id: src.data.id })).ok).toBe(false);
    expect(
      (await deleteCategory(t.db, 'u1', { id: src.data.id, reassignTo: wrongType.data.id })).ok,
    ).toBe(false);
    // ничего не пострадало
    expect(
      (await t.db.select().from(categories).where(eq(categories.id, src.data.id))).length,
    ).toBe(1);

    await setArchived(t.db, 'u1', dst.data.id, true);
    expect(
      (await deleteCategory(t.db, 'u1', { id: src.data.id, reassignTo: dst.data.id })).ok,
    ).toBe(false);
    await setArchived(t.db, 'u1', dst.data.id, false);

    const res = await deleteCategory(t.db, 'u1', { id: src.data.id, reassignTo: dst.data.id });
    expect(res.ok).toBe(true);
    expect(
      (await t.db.select().from(categories).where(eq(categories.id, src.data.id))).length,
    ).toBe(0);
    const moved = await t.db
      .select()
      .from(transactions)
      .where(eq(transactions.categoryId, dst.data.id));
    expect(moved.length).toBe(2);
  });

  it('нельзя трогать чужие категории', async () => {
    const mine = await createCategory(t.db, 'u1', { type: 'expense', name: 'Моя', ...base });
    if (!mine.ok) throw new Error('setup');
    expect((await updateCategory(t.db, 'u2', { id: mine.data.id, name: 'Взлом' })).ok).toBe(false);
    expect((await setArchived(t.db, 'u2', mine.data.id, true)).ok).toBe(false);
    expect((await deleteCategory(t.db, 'u2', { id: mine.data.id })).ok).toBe(false);
  });

  it('listCategories считает операции и сумму за месяц', async () => {
    const c = await createCategory(t.db, 'u2', { type: 'income', name: 'Стат', ...base });
    if (!c.ok) throw new Error('setup');
    await addTx('u2', c.data.id, 'income', 500);
    await t.db.insert(transactions).values({
      userId: 'u2',
      categoryId: c.data.id,
      type: 'income',
      amountMinor: 700,
      occurredOn: '2026-10-01',
    });
    const list = await listCategories(t.db, 'u2', 'income', {
      from: '2026-11-01',
      to: '2026-11-30',
    });
    const row = list.find((r) => r.id === c.data.id)!;
    expect(row.txCount).toBe(2);
    expect(row.monthTotalMinor).toBe(500);
  });
});
