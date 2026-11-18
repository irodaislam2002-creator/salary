import { and, asc, eq, sql } from 'drizzle-orm';
import { categoryNameKey } from '@/lib/category-name';
import type {
  CreateCategoryInput,
  DeleteCategoryInput,
  UpdateCategoryInput,
} from '@/lib/validators/category';
import type { Db } from '../db';
import { categories, transactions, type TransactionType } from '../db/schema';
import { fail, ok, type ActionResult } from './result';

/**
 * Бизнес-логика категорий. Все функции принимают `db` и `userId` явно,
 * поэтому тестируются на временной БД. userId всегда берётся из сессии в actions.
 */

export type CategoryWithStats = {
  id: string;
  type: TransactionType;
  name: string;
  icon: string;
  color: string;
  isArchived: boolean;
  txCount: number;
  monthTotalMinor: number;
};

/** Категории пользователя заданного типа с числом операций и суммой за месяц [from, to]. */
export async function listCategories(
  db: Db,
  userId: string,
  type: TransactionType,
  month: { from: string; to: string },
): Promise<CategoryWithStats[]> {
  const rows = await db
    .select({
      id: categories.id,
      type: categories.type,
      name: categories.name,
      icon: categories.icon,
      color: categories.color,
      isArchived: categories.isArchived,
      txCount: sql<number>`count(${transactions.id})`,
      monthTotalMinor: sql<number>`coalesce(sum(case when ${transactions.occurredOn} between ${month.from} and ${month.to} then ${transactions.amountMinor} else 0 end), 0)`,
    })
    .from(categories)
    .leftJoin(transactions, eq(transactions.categoryId, categories.id))
    .where(and(eq(categories.userId, userId), eq(categories.type, type)))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows.map((r) => ({
    ...r,
    txCount: Number(r.txCount),
    monthTotalMinor: Number(r.monthTotalMinor),
  }));
}

async function findOwned(db: Db, userId: string, id: string) {
  return db.query.categories.findFirst({
    where: and(eq(categories.id, id), eq(categories.userId, userId)),
  });
}

async function nameTaken(
  db: Db,
  userId: string,
  type: TransactionType,
  nameKey: string,
  exceptId?: string,
) {
  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.userId, userId),
        eq(categories.type, type),
        eq(categories.nameKey, nameKey),
      ),
    );
  return rows.some((r) => r.id !== exceptId);
}

const DUPLICATE = 'Категория с таким названием уже есть';

export async function createCategory(
  db: Db,
  userId: string,
  input: CreateCategoryInput,
): Promise<ActionResult<{ id: string }>> {
  const nameKey = categoryNameKey(input.name);
  if (await nameTaken(db, userId, input.type, nameKey)) {
    return fail(DUPLICATE, { name: DUPLICATE });
  }
  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${categories.sortOrder}), -1) + 1` })
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.type, input.type)));
  const id = crypto.randomUUID();
  try {
    await db.insert(categories).values({
      id,
      userId,
      type: input.type,
      name: input.name,
      nameKey,
      icon: input.icon,
      color: input.color,
      sortOrder: Number(next),
    });
  } catch (e) {
    // гонка: уникальный индекс (user_id, type, name_key)
    if (isUniqueViolation(e)) return fail(DUPLICATE, { name: DUPLICATE });
    throw e;
  }
  return ok({ id });
}

export async function updateCategory(
  db: Db,
  userId: string,
  input: UpdateCategoryInput,
): Promise<ActionResult> {
  const current = await findOwned(db, userId, input.id);
  if (!current) return fail('Категория не найдена');

  const nextType = input.type ?? current.type;
  if (nextType !== current.type) {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)` })
      .from(transactions)
      .where(eq(transactions.categoryId, current.id));
    if (Number(n) > 0) {
      return fail('Нельзя изменить тип: у категории есть операции. Перенесите или удалите их.');
    }
  }

  const nextName = input.name ?? current.name;
  const nameKey = categoryNameKey(nextName);
  if (
    (nameKey !== current.nameKey || nextType !== current.type) &&
    (await nameTaken(db, userId, nextType, nameKey, current.id))
  ) {
    return fail(DUPLICATE, { name: DUPLICATE });
  }

  try {
    await db
      .update(categories)
      .set({
        type: nextType,
        name: nextName,
        nameKey,
        icon: input.icon ?? current.icon,
        color: input.color ?? current.color,
      })
      .where(and(eq(categories.id, current.id), eq(categories.userId, userId)));
  } catch (e) {
    if (isUniqueViolation(e)) return fail(DUPLICATE, { name: DUPLICATE });
    throw e;
  }
  return ok(undefined);
}

export async function setArchived(
  db: Db,
  userId: string,
  id: string,
  isArchived: boolean,
): Promise<ActionResult> {
  const res = await db
    .update(categories)
    .set({ isArchived })
    .where(and(eq(categories.id, id), eq(categories.userId, userId)))
    .returning({ id: categories.id });
  return res.length ? ok(undefined) : fail('Категория не найдена');
}

/**
 * Удаляет категорию. Если у неё есть операции — требуется `reassignTo`
 * (другая категория того же типа, не архивная); перенос и удаление — одна транзакция БД.
 */
export async function deleteCategory(
  db: Db,
  userId: string,
  input: DeleteCategoryInput,
): Promise<ActionResult> {
  const current = await findOwned(db, userId, input.id);
  if (!current) return fail('Категория не найдена');

  return db.transaction(async (tx) => {
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)` })
      .from(transactions)
      .where(and(eq(transactions.categoryId, current.id), eq(transactions.userId, userId)));

    if (Number(n) > 0) {
      if (!input.reassignTo) {
        return fail('У категории есть операции: выберите, куда их перенести, или архивируйте её.');
      }
      if (input.reassignTo === current.id) return fail('Выберите другую категорию');
      const target = await tx.query.categories.findFirst({
        where: and(eq(categories.id, input.reassignTo), eq(categories.userId, userId)),
      });
      if (!target) return fail('Категория для переноса не найдена');
      if (target.type !== current.type)
        return fail('Перенос возможен только в категорию того же типа');
      if (target.isArchived) return fail('Нельзя переносить в архивную категорию');

      await tx
        .update(transactions)
        .set({ categoryId: target.id, updatedAt: Date.now() })
        .where(and(eq(transactions.categoryId, current.id), eq(transactions.userId, userId)));
    }

    await tx
      .delete(categories)
      .where(and(eq(categories.id, current.id), eq(categories.userId, userId)));
    return ok(undefined);
  });
}

function isUniqueViolation(e: unknown): boolean {
  const msg =
    e instanceof Error ? `${e.message} ${String((e as { cause?: unknown }).cause ?? '')}` : '';
  return /UNIQUE constraint failed/i.test(msg);
}
