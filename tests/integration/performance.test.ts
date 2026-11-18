import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCategory } from '../../src/server/services/categories';
import { expensesByCategory, monthlySeries, periodTotals } from '../../src/server/services/summary';
import { listTransactions, totalsForFilters } from '../../src/server/services/transactions';
import { transactions } from '../../src/server/db/schema';
import { createTestDb, insertUser } from '../helpers/test-db';

type T = Awaited<ReturnType<typeof createTestDb>>;
let t: T;
const catIds: string[] = [];
const N = 10_000;

beforeAll(async () => {
  t = await createTestDb();
  await insertUser(t.db, 'perf');
  await insertUser(t.db, 'noise');
  for (let i = 0; i < 10; i++) {
    const r = await createCategory(t.db, 'perf', {
      type: i < 8 ? 'expense' : 'income',
      name: `Кат ${i}`,
      icon: 'tag',
      color: '#10B981',
    });
    if (!r.ok) throw new Error('cat');
    catIds.push(r.data.id);
  }
  // 10 000 операций за 24 месяца + «шум» другого пользователя, чтобы индексы были осмысленны
  const rows = Array.from({ length: N }, (_, i) => {
    const ci = i % 10;
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');
    const year = 2025 + (i % 2);
    return {
      id: crypto.randomUUID(),
      userId: 'perf',
      categoryId: catIds[ci],
      type: (ci < 8 ? 'expense' : 'income') as 'expense' | 'income',
      amountMinor: 100 + (i % 5000),
      occurredOn: `${year}-${month}-${day}`,
      note: i % 7 === 0 ? `Заметка ${i}` : null,
      noteKey: i % 7 === 0 ? `заметка ${i}` : null,
    };
  });
  for (let i = 0; i < rows.length; i += 500) {
    await t.db.insert(transactions).values(rows.slice(i, i + 500));
  }
}, 120_000);
afterAll(() => t.cleanup());

async function plan(sql: string, args: (string | number)[] = []) {
  const res = await t.client.execute({ sql: `EXPLAIN QUERY PLAN ${sql}`, args });
  return res.rows.map((r) => String(r.detail)).join(' | ');
}

describe('EXPLAIN QUERY PLAN на 10 000 операций', () => {
  it('список (сортировка по дате) идёт по индексу, без полного скана и временной сортировки', async () => {
    const p = await plan(
      'select * from transactions where user_id = ? order by occurred_on desc, id desc limit 31',
      ['perf'],
    );
    expect(p).toMatch(/USING (COVERING )?INDEX transactions_user_date_idx/);
    expect(p).not.toMatch(/SCAN transactions(?! USING)/);
    expect(p).not.toMatch(/TEMP B-TREE/);
  });

  it('итоги за период используют индекс (user, type, date)', async () => {
    const p = await plan(
      'select type, sum(amount_minor) from transactions where user_id = ? and occurred_on >= ? and occurred_on <= ? group by type',
      ['perf', '2025-11-01', '2025-11-30'],
    );
    expect(p).toMatch(/USING (COVERING )?INDEX transactions_user_/);
    expect(p).not.toMatch(/SCAN transactions(?! USING)/);
  });

  it('расходы по категориям используют индекс (user, type, date)', async () => {
    const p = await plan(
      "select category_id, sum(amount_minor) from transactions where user_id = ? and type = 'expense' and occurred_on >= ? and occurred_on <= ? group by category_id",
      ['perf', '2025-01-01', '2025-12-31'],
    );
    expect(p).toMatch(/USING (COVERING )?INDEX transactions_user_type_date_idx/);
  });
});

describe('время запросов на 10 000 операций', () => {
  const LIMIT_MS = 250;
  async function time<T>(fn: () => Promise<T>) {
    const start = performance.now();
    const out = await fn();
    return { ms: performance.now() - start, out };
  }

  it('первая страница списка', async () => {
    const { ms, out } = await time(() => listTransactions(t.db, 'perf', {}));
    expect(out.rows).toHaveLength(30);
    expect(ms).toBeLessThan(LIMIT_MS);
  });

  it('список с фильтрами и поиском', async () => {
    const { ms } = await time(() =>
      listTransactions(t.db, 'perf', { type: 'expense', q: 'заметка 7', from: '2025-01-01' }),
    );
    expect(ms).toBeLessThan(LIMIT_MS);
  });

  it('итоги, категории и динамика для дашборда', async () => {
    const range = { from: '2025-01-01', to: '2025-12-31' };
    const a = await time(() => periodTotals(t.db, 'perf', range));
    const b = await time(() => expensesByCategory(t.db, 'perf', range));
    const c = await time(() => monthlySeries(t.db, 'perf', '2026-12', 12));
    const d = await time(() => totalsForFilters(t.db, 'perf', {}));
    expect(a.out.count).toBeGreaterThan(0);
    expect(b.out.length).toBeGreaterThan(0);
    expect(c.out).toHaveLength(12);
    expect(d.out.count).toBe(N);
    for (const r of [a, b, c, d]) expect(r.ms).toBeLessThan(LIMIT_MS);
  });
});
