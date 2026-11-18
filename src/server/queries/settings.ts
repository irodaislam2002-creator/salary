import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { userSettings, type Currency } from '../db/schema';

/** Настройки пользователя; при отсутствии строки — значения по умолчанию. */
export async function getUserSettings(userId: string) {
  const row = await db.query.userSettings.findFirst({ where: eq(userSettings.userId, userId) });
  return {
    currency: (row?.currency ?? 'UZS') as Currency,
    weekStartsOn: row?.weekStartsOn ?? 1,
  };
}
