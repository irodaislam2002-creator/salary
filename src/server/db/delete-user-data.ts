import { eq } from 'drizzle-orm';
import type { Db } from './index';
import { categories, transactions, userSettings } from './schema';

/**
 * Удаляет все прикладные данные пользователя одной транзакцией.
 * Порядок важен: transactions → categories (FK RESTRICT) → user_settings.
 * Не полагаемся на каскад FK — явное удаление работает независимо от PRAGMA foreign_keys.
 */
export async function deleteUserData(db: Db, userId: string) {
  await db.transaction(async (tx) => {
    await tx.delete(transactions).where(eq(transactions.userId, userId));
    await tx.delete(categories).where(eq(categories.userId, userId));
    await tx.delete(userSettings).where(eq(userSettings.userId, userId));
  });
}
