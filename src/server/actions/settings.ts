'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { requireUser } from '@/lib/session';
import {
  changePasswordSchema,
  deleteAccountSchema,
  preferencesSchema,
  profileSchema,
  setPasswordSchema,
} from '@/lib/validators/settings';
import { db } from '../db';
import { userSettings } from '../db/schema';
import { getSignInMethods } from '../queries/account';
import { authErrorMessage } from '../services/auth-errors';
import { fail, ok, type ActionResult } from '../services/result';

function zodFail(error: import('zod').ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? '_')] ??= issue.message;
  return fail(Object.values(fieldErrors)[0] ?? 'Некорректные данные', fieldErrors);
}

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    await auth.api.updateUser({ body: { name: parsed.data.name }, headers: await headers() });
  } catch (e) {
    return fail(authErrorMessage(e));
  }
  revalidatePath('/', 'layout');
  return ok(undefined);
}

export async function updatePreferencesAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  await db
    .insert(userSettings)
    .values({ userId: user.id, ...parsed.data })
    .onConflictDoUpdate({ target: userSettings.userId, set: parsed.data });
  // валюта влияет на форматирование на всех экранах
  revalidatePath('/', 'layout');
  return ok(undefined);
}

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    await auth.api.changePassword({
      body: { ...parsed.data, revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch (e) {
    const msg = authErrorMessage(e);
    return fail(msg, msg === 'Неверный пароль' ? { currentPassword: msg } : undefined);
  }
  return ok(undefined);
}

/** Для аккаунтов, созданных через Google: задать пароль, чтобы входить и по email. */
export async function setPasswordAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = setPasswordSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  if ((await getSignInMethods(user.id)).hasPassword) {
    return fail('Пароль уже задан — используйте смену пароля');
  }
  try {
    await auth.api.setPassword({ body: parsed.data, headers: await headers() });
  } catch (e) {
    return fail(authErrorMessage(e));
  }
  revalidatePath('/settings');
  return ok(undefined);
}

/**
 * Удаление аккаунта. Подтверждение: ввод своего email; для аккаунтов с паролем — ещё и пароль.
 * Для входа только через Google требуется «свежая» сессия (иначе — повторный вход).
 * Данные пользователя удаляются хуком beforeDelete в auth.ts.
 */
export async function deleteAccountAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  if (parsed.data.confirmEmail.toLowerCase() !== user.email.toLowerCase()) {
    const msg = 'Email не совпадает с email аккаунта';
    return fail(msg, { confirmEmail: msg });
  }
  const { hasPassword } = await getSignInMethods(user.id);
  if (hasPassword && !parsed.data.password) {
    return fail('Введите пароль', { password: 'Введите пароль' });
  }
  try {
    await auth.api.deleteUser({
      body: hasPassword ? { password: parsed.data.password } : {},
      headers: await headers(),
    });
  } catch (e) {
    const msg = authErrorMessage(e);
    return fail(msg, msg === 'Неверный пароль' ? { password: msg } : undefined);
  }
  return ok(undefined);
}
