import { and, desc, eq, inArray, lt, or, sql, type SQL } from 'drizzle-orm';
import { parseAmountToMinor } from '@/lib/money';
import type {
  ListFilters,
  RestoreTransactionInput,
  TransactionInput,
  UpdateTransactionInput,
} from '@/lib/validators/transaction';
import type { Db } from '../db';
import { categories, transactions, type Currency, type TransactionType } from '../db/schema';
import { fail, ok, type ActionResult } from './result';

export const PAGE_SIZE = 30;

export type TransactionRow = {
  id: string;
  type: TransactionType;
  amountMinor: number;
  occurredOn: string;
  note: string | null;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  categoryArchived: boolean;
};

export type DayTotals = Record<string, { income: number; expense: number }>;

/** Проверка инварианта: категория принадлежит пользователю, того же типа, не архивная. */
async function checkCategory(
  db: Db,
  userId: string,
  categoryId: string,
  type: TransactionType,
  opts: { allowArchived?: boolean } = {},
): Promise<string | null> {
  const cat = await db.query.categories.findFirst({
    where: and(eq(categories.id, categoryId), eq(categories.userId, userId)),
  });
  if (!cat) return 'Категория не найдена';
  if (cat.type !== type) return 'Тип категории не совпадает с типом операции';
  if (cat.isArchived && !opts.allowArchived) return 'Категория в архиве';
  return null;
}

type ParsedAmount = { ok: true; minor: number } | { ok: false; error: string };

function parseAmount(amount: string, currency: Currency): ParsedAmount {
  const minor = parseAmountToMinor(amount, currency);
  if (minor === null || minor <= 0) {
    return {
      ok: false,
      error:
        currency === 'UZS'
          ? 'Введите целую сумму больше нуля'
          : 'Введите сумму больше нуля (до 2 знаков после запятой)',
    };
  }
  return { ok: true, minor };
}

/** Ключ поиска по заметке: SQLite lower() не понимает кириллицу, поэтому нормализуем в приложении. */
export function noteKey(note: string | null | undefined): string | null {
  return note ? note.trim().toLocaleLowerCase('ru') : null;
}

export async function createTransaction(
  db: Db,
  userId: string,
  input: TransactionInput,
  currency: Currency,
): Promise<ActionResult<{ id: string }>> {
  const amount = parseAmount(input.amount, currency);
  if (!amount.ok) return fail(amount.error, { amount: amount.error });
  const catError = await checkCategory(db, userId, input.categoryId, input.type);
  if (catError) return fail(catError, { categoryId: catError });

  const id = crypto.randomUUID();
  await db.insert(transactions).values({
    id,
    userId,
    categoryId: input.categoryId,
    type: input.type,
    amountMinor: amount.minor,
    occurredOn: input.occurredOn,
    note: input.note ?? null,
    noteKey: noteKey(input.note),
  });
  return ok({ id });
}

export async function updateTransaction(
  db: Db,
  userId: string,
  input: UpdateTransactionInput,
  currency: Currency,
): Promise<ActionResult> {
  const current = await db.query.transactions.findFirst({
    where: and(eq(transactions.id, input.id), eq(transactions.userId, userId)),
  });
  if (!current) return fail('Операция не найдена');
  const amount = parseAmount(input.amount, currency);
  if (!amount.ok) return fail(amount.error, { amount: amount.error });
  // Архивную категорию оставить можно (операция уже в ней), выбрать новую архивную — нельзя
  const catError = await checkCategory(db, userId, input.categoryId, input.type, {
    allowArchived: input.categoryId === current.categoryId,
  });
  if (catError) return fail(catError, { categoryId: catError });

  await db
    .update(transactions)
    .set({
      categoryId: input.categoryId,
      type: input.type,
      amountMinor: amount.minor,
      occurredOn: input.occurredOn,
      note: input.note ?? null,
      noteKey: noteKey(input.note),
      updatedAt: Date.now(),
    })
    .where(and(eq(transactions.id, current.id), eq(transactions.userId, userId)));
  return ok(undefined);
}

export async function deleteTransaction(
  db: Db,
  userId: string,
  id: string,
): Promise<ActionResult<RestoreTransactionInput>> {
  const current = await db.query.transactions.findFirst({
    where: and(eq(transactions.id, id), eq(transactions.userId, userId)),
  });
  if (!current) return fail('Операция не найдена');
  await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  return ok({
    id: current.id,
    type: current.type,
    categoryId: current.categoryId,
    amountMinor: current.amountMinor,
    occurredOn: current.occurredOn,
    note: current.note,
  });
}

/** Отмена удаления: возвращает операцию с тем же id (если категория ещё существует). */
export async function restoreTransaction(
  db: Db,
  userId: string,
  snap: RestoreTransactionInput,
): Promise<ActionResult> {
  const catError = await checkCategory(db, userId, snap.categoryId, snap.type, {
    allowArchived: true,
  });
  if (catError) return fail(catError);
  const exists = await db.query.transactions.findFirst({
    where: eq(transactions.id, snap.id),
    columns: { id: true },
  });
  if (exists) return fail('Операция уже существует');
  await db.insert(transactions).values({
    id: snap.id,
    userId,
    categoryId: snap.categoryId,
    type: snap.type,
    amountMinor: snap.amountMinor,
    occurredOn: snap.occurredOn,
    note: snap.note,
    noteKey: noteKey(snap.note),
  });
  return ok(undefined);
}

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

function filterConditions(userId: string, f: ListFilters): SQL[] {
  const conds: SQL[] = [eq(transactions.userId, userId)];
  if (f.type) conds.push(eq(transactions.type, f.type));
  if (f.categoryId) conds.push(eq(transactions.categoryId, f.categoryId));
  if (f.from) conds.push(sql`${transactions.occurredOn} >= ${f.from}`);
  if (f.to) conds.push(sql`${transactions.occurredOn} <= ${f.to}`);
  if (f.q) {
    const key = f.q.trim().toLocaleLowerCase('ru');
    if (key) conds.push(sql`${transactions.noteKey} LIKE ${`%${escapeLike(key)}%`} ESCAPE '\\'`);
  }
  return conds;
}

/** Страница операций (новые сверху) + курсор следующей страницы. */
export async function listTransactions(
  db: Db,
  userId: string,
  filters: ListFilters,
): Promise<{ rows: TransactionRow[]; nextCursor: string | null; dayTotals: DayTotals }> {
  const conds = filterConditions(userId, filters);
  if (filters.cursor) {
    const [d, id] = filters.cursor.split('|');
    if (d && id) {
      conds.push(
        or(
          lt(transactions.occurredOn, d),
          and(eq(transactions.occurredOn, d), lt(transactions.id, id)),
        )!,
      );
    }
  }

  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amountMinor: transactions.amountMinor,
      occurredOn: transactions.occurredOn,
      note: transactions.note,
      categoryId: categories.id,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      categoryArchived: categories.isArchived,
    })
    .from(transactions)
    .innerJoin(categories, eq(categories.id, transactions.categoryId))
    .where(and(...conds))
    .orderBy(desc(transactions.occurredOn), desc(transactions.id))
    .limit(PAGE_SIZE + 1);

  const hasMore = rows.length > PAGE_SIZE;
  const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
  const last = page[page.length - 1];

  // Подытоги по дням считаем в БД по полным дням (с теми же фильтрами), а не по загруженной части
  const dates = Array.from(new Set(page.map((r) => r.occurredOn)));
  const dayTotals: DayTotals = {};
  if (dates.length) {
    const { cursor: _cursor, from: _from, to: _to, ...rest } = filters;
    void _cursor;
    void _from;
    void _to;
    const sums = await db
      .select({
        date: transactions.occurredOn,
        type: transactions.type,
        total: sql<number>`sum(${transactions.amountMinor})`,
      })
      .from(transactions)
      .where(and(...filterConditions(userId, rest), inArray(transactions.occurredOn, dates)))
      .groupBy(transactions.occurredOn, transactions.type);
    for (const s of sums) {
      dayTotals[s.date] ??= { income: 0, expense: 0 };
      dayTotals[s.date][s.type] = Number(s.total);
    }
  }

  return {
    rows: page,
    nextCursor: hasMore && last ? `${last.occurredOn}|${last.id}` : null,
    dayTotals,
  };
}

/** Итоги по фильтру: доходы, расходы, число операций. */
export async function totalsForFilters(db: Db, userId: string, filters: ListFilters) {
  const { cursor: _c, ...rest } = filters;
  void _c;
  const rows = await db
    .select({
      type: transactions.type,
      total: sql<number>`sum(${transactions.amountMinor})`,
      n: sql<number>`count(*)`,
    })
    .from(transactions)
    .where(and(...filterConditions(userId, rest)))
    .groupBy(transactions.type);
  const out = { income: 0, expense: 0, count: 0 };
  for (const r of rows) {
    out[r.type] = Number(r.total);
    out.count += Number(r.n);
  }
  return out;
}
