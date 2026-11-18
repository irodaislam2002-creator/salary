import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { account } from '../db/schema';

/** Способы входа пользователя: пароль и/или Google. */
export async function getSignInMethods(userId: string) {
  const rows = await db
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, userId));
  const ids = new Set(rows.map((r) => r.providerId));
  return { hasPassword: ids.has('credential'), hasGoogle: ids.has('google') };
}
