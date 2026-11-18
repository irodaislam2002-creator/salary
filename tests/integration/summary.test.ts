import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parsePeriod, shiftPeriod } from '../../src/lib/period';
import { computeDelta, groupSlices } from '../../src/lib/summary-utils';
import { createCategory } from '../../src/server/services/categories';
import { expensesByCategory, monthlySeries, periodTotals } from '../../src/server/services/summary';
import { createTransaction } from '../../src/server/services/transactions';
import { createTestDb, insertUser } from '../helpers/test-db';

type T = Awaited<ReturnType<typeof createTestDb>>;
let t: T;
let food: string;
let taxi: string;
let salary: string;
let foreign: string;

async function cat(user: string, type: 'income' | 'expense', name: string) {
  const r = await createCategory(t.db, user, { type, name, icon: 'tag', color: '#10B981' });
  if (!r.ok) throw new Error('cat');
  return r.data.id;
}
async function tx(
  user: string,
  type: 'income' | 'expense',
  categoryId: string,
  amount: string,
  on: string,
) {
  const r = await createTransaction(
    t.db,
    user,
    { type, amount, categoryId, occurredOn: on },
    'USD',
  );
  if (!r.ok) throw new Error(r.error);
}

beforeAll(async () => {
  t = await createTestDb();
  await insertUser(t.db, 'u');
  await insertUser(t.db, 'other');
  food = await cat('u', 'expense', 'Еда');
  taxi = await cat('u', 'expense', 'Такси');
  salary = await cat('u', 'income', 'Зарплата');
  foreign = await cat('other', 'expense', 'Чужая');

  // Тестовый набор с известным ручным расчётом (USD, суммы в долларах):
  // ноябрь: доход 1000.50; расходы 100.10 + 50 + 25.25 (еда 125.35, такси 50)
  await tx('u', 'income', salary, '1000.50', '2026-11-01');
  await tx('u', 'expense', food, '100.10', '2026-11-03');
  await tx('u', 'expense', food, '25.25', '2026-11-30');
  await tx('u', 'expense', taxi, '50', '2026-11-15');
  // октябрь: доход 800, расход 200 (еда)
  await tx('u', 'income', salary, '800', '2026-10-31');
  await tx('u', 'expense', food, '200', '2026-10-01');
  // чужие данные не должны попадать
  await tx('other', 'expense', foreign, '9999', '2026-11-10');
});
afterAll(() => t.cleanup());

describe('summary queries', () => {
  it('итоги за период совпадают с ручным расчётом (граничные даты включены)', async () => {
    const nov = await periodTotals(t.db, 'u', { from: '2026-11-01', to: '2026-11-30' });
    expect(nov).toEqual({ income: 100_050, expense: 17_535, count: 4 });
    const oct = await periodTotals(t.db, 'u', { from: '2026-10-01', to: '2026-10-31' });
    expect(oct).toEqual({ income: 80_000, expense: 20_000, count: 2 });
  });

  it('расходы по категориям: сортировка по убыванию, только расходы, только свои', async () => {
    const rows = await expensesByCategory(t.db, 'u', { from: '2026-11-01', to: '2026-11-30' });
    expect(rows.map((r) => [r.name, r.total])).toEqual([
      ['Еда', 12_535],
      ['Такси', 5_000],
    ]);
  });

  it('динамика по месяцам: нужное число месяцев, пустые заполнены нулями', async () => {
    const s = await monthlySeries(t.db, 'u', '2026-11', 6);
    expect(s.map((p) => p.month)).toEqual([
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
    ]);
    expect(s[0]).toEqual({ month: '2026-06', income: 0, expense: 0 });
    expect(s[4]).toEqual({ month: '2026-10', income: 80_000, expense: 20_000 });
    expect(s[5]).toEqual({ month: '2026-11', income: 100_050, expense: 17_535 });
  });

  it('данные другого пользователя изолированы', async () => {
    const other = await periodTotals(t.db, 'other', { from: '2026-11-01', to: '2026-11-30' });
    expect(other.expense).toBe(999_900);
    const mine = await monthlySeries(t.db, 'u', '2026-11', 1);
    expect(mine[0].expense).toBe(17_535);
  });
});

describe('summary utils', () => {
  it('дельта: рост, падение, нулевая база', () => {
    expect(computeDelta(120, 100)).toEqual({ diff: 20, percent: 20, direction: 'up' });
    expect(computeDelta(50, 100)).toEqual({ diff: -50, percent: -50, direction: 'down' });
    expect(computeDelta(10, 0).percent).toBeNull();
    expect(computeDelta(5, 5).direction).toBe('flat');
  });

  it('groupSlices: < 3% и хвост сворачиваются в «Остальное»', () => {
    const mk = (n: string, total: number) => ({
      categoryId: n,
      name: n,
      icon: 'tag',
      color: '#000000',
      total,
    });
    const slices = groupSlices([mk('a', 600), mk('b', 300), mk('c', 90), mk('d', 8), mk('e', 2)]);
    expect(slices.map((s) => s.name)).toEqual(['a', 'b', 'c', 'Остальное']);
    const other = slices[3];
    expect(other.total).toBe(10);
    expect(other.merged?.length).toBe(2);
    expect(slices.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
  });

  it('groupSlices: одна мелкая категория остаётся сама, не более 6 + «Остальное»', () => {
    const mk = (n: string, total: number) => ({
      categoryId: n,
      name: n,
      icon: 'tag',
      color: '#000000',
      total,
    });
    expect(groupSlices([mk('a', 99), mk('b', 1)]).map((s) => s.name)).toEqual(['a', 'b']);
    const many = Array.from({ length: 10 }, (_, i) => mk(`c${i}`, 100 - i));
    const out = groupSlices(many);
    expect(out.length).toBe(7);
    expect(out[6].name).toBe('Остальное');
    expect(groupSlices([])).toEqual([]);
  });

  it('периоды: по умолчанию текущий месяц, год, сдвиг', () => {
    const p = parsePeriod({}, '2026-11-18');
    expect([p.kind, p.key, p.from, p.to]).toEqual(['month', '2026-11', '2026-11-01', '2026-11-30']);
    expect(p.prev.from).toBe('2026-10-01');
    expect(parsePeriod({ m: 'bad' }, '2026-11-18').key).toBe('2026-11');
    const y = parsePeriod({ y: '2025' }, '2026-11-18');
    expect([y.kind, y.from, y.to, y.endMonth]).toEqual([
      'year',
      '2025-01-01',
      '2025-12-31',
      '2025-12',
    ]);
    expect(shiftPeriod(p, -1).key).toBe('2026-10');
    expect(shiftPeriod(y, 1).key).toBe('2026');
  });
});
