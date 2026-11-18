import { and, eq, sql } from 'drizzle-orm';
import { lastMonths, monthRange } from '@/lib/dates';
import type { CategoryTotal } from '@/lib/summary-utils';
import type { Db } from '../db';
import { categories, transactions } from '../db/schema';

export type Range = { from: string; to: string };

/** Итоги доходов и расходов за период (включительно). */
export async function periodTotals(db: Db, userId: string, range: Range) {
  const rows = await db
    .select({
      type: transactions.type,
      total: sql<number>`coalesce(sum(${transactions.amountMinor}), 0)`,
      n: sql<number>`count(*)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        sql`${transactions.occurredOn} >= ${range.from}`,
        sql`${transactions.occurredOn} <= ${range.to}`,
      ),
    )
    .groupBy(transactions.type);
  const out = { income: 0, expense: 0, count: 0 };
  for (const r of rows) {
    out[r.type] = Number(r.total);
    out.count += Number(r.n);
  }
  return out;
}

/** Расходы за период по категориям (все категории с ненулевой суммой). */
export async function expensesByCategory(
  db: Db,
  userId: string,
  range: Range,
): Promise<CategoryTotal[]> {
  const rows = await db
    .select({
      categoryId: categories.id,
      name: categories.name,
      icon: categories.icon,
      color: categories.color,
      total: sql<number>`sum(${transactions.amountMinor})`,
    })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, 'expense'),
        sql`${transactions.occurredOn} >= ${range.from}`,
        sql`${transactions.occurredOn} <= ${range.to}`,
      ),
    )
    .groupBy(categories.id)
    .orderBy(sql`sum(${transactions.amountMinor}) desc`);
  return rows.map((r) => ({ ...r, total: Number(r.total) }));
}

export type MonthPoint = { month: string; income: number; expense: number };

/** Динамика по месяцам: `n` месяцев, заканчивающихся `endMonth`; пустые месяцы заполнены нулями. */
export async function monthlySeries(
  db: Db,
  userId: string,
  endMonth: string,
  n: number,
): Promise<MonthPoint[]> {
  const months = lastMonths(endMonth, n);
  const from = monthRange(months[0]).from;
  const to = monthRange(endMonth).to;
  const rows = await db
    .select({
      month: sql<string>`substr(${transactions.occurredOn}, 1, 7)`,
      type: transactions.type,
      total: sql<number>`sum(${transactions.amountMinor})`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        sql`${transactions.occurredOn} >= ${from}`,
        sql`${transactions.occurredOn} <= ${to}`,
      ),
    )
    .groupBy(sql`substr(${transactions.occurredOn}, 1, 7)`, transactions.type);

  const byMonth = new Map(months.map((m) => [m, { month: m, income: 0, expense: 0 }]));
  for (const r of rows) {
    const point = byMonth.get(r.month);
    if (point) point[r.type] = Number(r.total);
  }
  return months.map((m) => byMonth.get(m)!);
}
