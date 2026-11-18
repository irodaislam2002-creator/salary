import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../db';
import { categories, type TransactionType } from '../db/schema';

export type FormCategory = {
  id: string;
  type: TransactionType;
  name: string;
  icon: string;
  color: string;
  isArchived: boolean;
};

/** Все категории пользователя (включая архивные — нужны для отображения старых операций и фильтров). */
export async function listAllCategories(userId: string): Promise<FormCategory[]> {
  return db
    .select({
      id: categories.id,
      type: categories.type,
      name: categories.name,
      icon: categories.icon,
      color: categories.color,
      isArchived: categories.isArchived,
    })
    .from(categories)
    .where(and(eq(categories.userId, userId)))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}
