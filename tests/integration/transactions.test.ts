import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCategory, setArchived } from '../../src/server/services/categories';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  restoreTransaction,
  totalsForFilters,
  updateTransaction,
} from '../../src/server/services/transactions';
import { createTestDb, insertUser } from '../helpers/test-db';

type T = Awaited<ReturnType<typeof createTestDb>>;
let t: T;
let exp1: string;
let inc1: string;
let otherUserExp: string;

const base = { icon: 'tag', color: '#10B981' };

async function mkCat(user: string, type: 'income' | 'expense', name: string) {
  const r = await createCategory(t.db, user, { type, name, ...base });
  if (!r.ok) throw new Error('cat');
  return r.data.id;
}

beforeAll(async () => {
  t = await createTestDb();
  await insertUser(t.db, 'a');
  await insertUser(t.db, 'b');
  exp1 = await mkCat('a', 'expense', 'Еда');
  inc1 = await mkCat('a', 'income', 'Зарплата');
  otherUserExp = await mkCat('b', 'expense', 'Чужая');
});
afterAll(() => t.cleanup());

const mk = (over: Partial<Parameters<typeof createTransaction>[2]> = {}) => ({
  type: 'expense' as const,
  amount: '15 000',
  categoryId: exp1,
  occurredOn: '2026-11-10',
  ...over,
});

describe('transactions service', () => {
  it('создаёт операцию, сумма хранится в minor', async () => {
    const r = await createTransaction(t.db, 'a', mk(), 'UZS');
    expect(r.ok).toBe(true);
    const list = await listTransactions(t.db, 'a', {});
    expect(list.rows[0].amountMinor).toBe(1_500_000);
  });

  it('отклоняет нулевую/некорректную сумму и дробную для UZS', async () => {
    expect((await createTransaction(t.db, 'a', mk({ amount: '0' }), 'UZS')).ok).toBe(false);
    expect((await createTransaction(t.db, 'a', mk({ amount: 'abc' }), 'UZS')).ok).toBe(false);
    expect((await createTransaction(t.db, 'a', mk({ amount: '10,5' }), 'UZS')).ok).toBe(false);
    expect((await createTransaction(t.db, 'a', mk({ amount: '10,5' }), 'USD')).ok).toBe(true);
  });

  it('инварианты категории: тип, владелец, архив', async () => {
    // тип операции ≠ тип категории
    expect((await createTransaction(t.db, 'a', mk({ type: 'income' }), 'UZS')).ok).toBe(false);
    // чужая категория
    expect((await createTransaction(t.db, 'a', mk({ categoryId: otherUserExp }), 'UZS')).ok).toBe(
      false,
    );
    // архивная
    const arch = await mkCat('a', 'expense', 'Архивная');
    await setArchived(t.db, 'a', arch, true);
    expect((await createTransaction(t.db, 'a', mk({ categoryId: arch }), 'UZS')).ok).toBe(false);
  });

  it('изоляция: нельзя читать, менять и удалять чужие операции', async () => {
    const r = await createTransaction(t.db, 'a', mk({ note: 'секрет' }), 'UZS');
    if (!r.ok) throw new Error('setup');
    const asB = await listTransactions(t.db, 'b', {});
    expect(asB.rows.find((x) => x.id === r.data.id)).toBeUndefined();
    expect(
      (
        await updateTransaction(
          t.db,
          'b',
          { id: r.data.id, ...mk({ categoryId: otherUserExp }) },
          'UZS',
        )
      ).ok,
    ).toBe(false);
    expect((await deleteTransaction(t.db, 'b', r.data.id)).ok).toBe(false);
  });

  it('обновляет операцию; смена типа требует категорию того же типа', async () => {
    const r = await createTransaction(t.db, 'a', mk(), 'UZS');
    if (!r.ok) throw new Error('setup');
    const bad = await updateTransaction(
      t.db,
      'a',
      { id: r.data.id, ...mk({ type: 'income' }) },
      'UZS',
    );
    expect(bad.ok).toBe(false);
    const good = await updateTransaction(
      t.db,
      'a',
      { id: r.data.id, ...mk({ type: 'income', categoryId: inc1, amount: '1 000 000' }) },
      'UZS',
    );
    expect(good.ok).toBe(true);
    const row = (await listTransactions(t.db, 'a', { type: 'income' })).rows.find(
      (x) => x.id === r.data.id,
    )!;
    expect(row.amountMinor).toBe(100_000_000);
    expect(row.categoryName).toBe('Зарплата');
  });

  it('удаление возвращает снимок, restore возвращает операцию с тем же id', async () => {
    const r = await createTransaction(t.db, 'a', mk({ note: 'undo' }), 'UZS');
    if (!r.ok) throw new Error('setup');
    const del = await deleteTransaction(t.db, 'a', r.data.id);
    if (!del.ok) throw new Error('delete');
    expect((await listTransactions(t.db, 'a', { q: 'undo' })).rows.length).toBe(0);
    expect((await restoreTransaction(t.db, 'a', del.data)).ok).toBe(true);
    expect((await listTransactions(t.db, 'a', { q: 'undo' })).rows[0].id).toBe(r.data.id);
    // повторный restore — ошибка
    expect((await restoreTransaction(t.db, 'a', del.data)).ok).toBe(false);
    // чужой пользователь не может восстановить в свою учётку чужую категорию
    expect((await restoreTransaction(t.db, 'b', del.data)).ok).toBe(false);
  });

  it('фильтры и поиск (кириллица в любом регистре)', async () => {
    await createTransaction(
      t.db,
      'b',
      { ...mk({ categoryId: otherUserExp, note: 'Кофе утром' }) },
      'UZS',
    );
    expect((await listTransactions(t.db, 'b', { q: 'кофе' })).rows.length).toBe(1);
    expect((await listTransactions(t.db, 'b', { q: 'КОФЕ' })).rows.length).toBe(1);
    expect((await listTransactions(t.db, 'b', { q: '50%' })).rows.length).toBe(0);
    expect((await listTransactions(t.db, 'b', { from: '2026-11-11' })).rows.length).toBe(0);
    expect((await listTransactions(t.db, 'b', { type: 'income' })).rows.length).toBe(0);
  });

  it('курсорная пагинация: 30 на страницу, без пропусков и дублей', async () => {
    await insertUserTx();
    const ids = new Set<string>();
    let cursor: string | undefined;
    let pages = 0;
    do {
      const page = await listTransactions(t.db, 'c', { cursor });
      for (const r of page.rows) {
        expect(ids.has(r.id)).toBe(false);
        ids.add(r.id);
      }
      cursor = page.nextCursor ?? undefined;
      pages++;
    } while (cursor);
    expect(ids.size).toBe(65);
    expect(pages).toBe(3);
  });

  it('подытоги по дням считаются по всему дню и с учётом типа', async () => {
    const page = await listTransactions(t.db, 'c', {});
    const day = page.rows[0].occurredOn;
    expect(page.dayTotals[day].expense).toBeGreaterThan(0);
    const totals = await totalsForFilters(t.db, 'c', {});
    expect(totals.count).toBe(65);
  });
});

async function insertUserTx() {
  await insertUser(t.db, 'c');
  const cat = await mkCat('c', 'expense', 'Еда');
  for (let i = 0; i < 65; i++) {
    const day = String((i % 20) + 1).padStart(2, '0'); // много операций в один день
    const r = await createTransaction(
      t.db,
      'c',
      { type: 'expense', amount: String(100 + i), categoryId: cat, occurredOn: `2026-10-${day}` },
      'UZS',
    );
    if (!r.ok) throw new Error('seed');
  }
}
