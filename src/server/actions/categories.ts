'use server';

import { revalidatePath } from 'next/cache';
import {
  categoryIdSchema,
  createCategorySchema,
  deleteCategorySchema,
  updateCategorySchema,
} from '@/lib/validators/category';
import { requireUser } from '@/lib/session';
import { db } from '../db';
import * as service from '../services/categories';
import { fail, type ActionResult } from '../services/result';

function zodFail(error: import('zod').ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_');
    fieldErrors[key] ??= issue.message;
  }
  return fail(Object.values(fieldErrors)[0] ?? 'Некорректные данные', fieldErrors);
}

function done<T>(res: ActionResult<T>): ActionResult<T> {
  if (res.ok) {
    revalidatePath('/categories');
    revalidatePath('/transactions');
    revalidatePath('/dashboard');
  }
  return res;
}

export async function createCategoryAction(input: unknown) {
  const user = await requireUser();
  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.createCategory(db, user.id, parsed.data));
}

export async function updateCategoryAction(input: unknown) {
  const user = await requireUser();
  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.updateCategory(db, user.id, parsed.data));
}

export async function archiveCategoryAction(input: unknown) {
  const user = await requireUser();
  const parsed = categoryIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.setArchived(db, user.id, parsed.data.id, true));
}

export async function restoreCategoryAction(input: unknown) {
  const user = await requireUser();
  const parsed = categoryIdSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.setArchived(db, user.id, parsed.data.id, false));
}

export async function deleteCategoryAction(input: unknown) {
  const user = await requireUser();
  const parsed = deleteCategorySchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  return done(await service.deleteCategory(db, user.id, parsed.data));
}
