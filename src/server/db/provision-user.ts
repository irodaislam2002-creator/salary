import { categoryNameKey } from '../../lib/category-name';
import type { Db } from './index';
import { categories, userSettings } from './schema';
import { DEFAULT_CATEGORIES } from './seed-categories';

/**
 * Создаёт настройки и стартовые категории нового пользователя.
 * Идемпотентна: повторный вызов не создаёт дублей. Выполняется одной транзакцией.
 */
export async function provisionUser(db: Db, userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(userSettings).values({ userId }).onConflictDoNothing();
    await tx
      .insert(categories)
      .values(
        DEFAULT_CATEGORIES.map((c, i) => ({
          ...c,
          userId,
          nameKey: categoryNameKey(c.name),
          sortOrder: i,
        })),
      )
      .onConflictDoNothing();
  });
}
