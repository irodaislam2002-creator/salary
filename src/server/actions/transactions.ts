'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/session';
import {
  listFiltersSchema,
  restoreTransactionSchema,
  transactionIdSchema,
  transactionInputSchema,
  updateTransactionSchema,
} from '@/lib/validators/transaction';
import { db } from '../db';
import { getUserSettings } from '../queries/settings';
import { fail, type ActionResult } from '../services/result';
import * as service from '../services/transactions';

function zodFail(error: import('zod').ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? '_')] ??= issue.message;
  return fail(Object.values(fieldErrors)[0] ?? 'Некорректные данные', fieldErrors);
}

function done<T>(res: ActionResult<T>): ActionResult<T> {
  if (res.ok) {
    revalidatePath('/transactions');
    revalidatePath('/dashboard');
    revalidatePath('/categories');
  }
  return res;
}

export async function createTransactionAction(input: unknown) {
  const user = await requireUser();
  const parsed = transactionInputSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { currency } = await getUserSettings(user.id);
  return done(await service.createTransaction(db, user.id, parsed.data, currency));
}

export async function updateTransactionAction(input: unknown) {
  const user = await requireUser();
  const parsed = updateTransactionSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { currency } = await getUserSettings(user.id);
  return done(await service.updateTransaction(db, user.id, parsed.data, currency));
}

export async function deleteTransactionAction(input: unknown) {
  const user = await requireUser();
  const parsed = transactionIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.deleteTransaction(db, user.id, parsed.data.id));
}

export async function restoreTransactionAction(input: unknown) {
  const user = await requireUser();
  const parsed = restoreTransactionSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.restoreTransaction(db, user.id, parsed.data));
}

/** Подгрузка следующей страницы списка («Показать ещё»). */
export async function loadMoreTransactionsAction(input: unknown) {
  const user = await requireUser();
  const parsed = listFiltersSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return { ok: true as const, data: await service.listTransactions(db, user.id, parsed.data) };
}
