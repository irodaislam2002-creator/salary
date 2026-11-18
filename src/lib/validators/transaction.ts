import { z } from 'zod';
import { isValidISODate } from '@/lib/dates';
import { TRANSACTION_TYPES } from '@/server/db/schema';

const type = z.enum(TRANSACTION_TYPES);
const date = z
  .string()
  .refine(isValidISODate, 'Некорректная дата')
  .refine((v) => v >= '2000-01-01' && v <= '2100-12-31', 'Дата вне допустимого диапазона');

export const transactionInputSchema = z.object({
  type,
  amount: z.string().trim().min(1, 'Введите сумму'),
  categoryId: z.string().min(1, 'Выберите категорию'),
  occurredOn: date,
  note: z
    .string()
    .trim()
    .max(200, 'Не более 200 символов')
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export const updateTransactionSchema = transactionInputSchema.extend({ id: z.string().min(1) });
export const transactionIdSchema = z.object({ id: z.string().min(1) });

/** Снимок транзакции для отмены удаления (Undo). */
export const restoreTransactionSchema = z.object({
  id: z.string().min(1),
  type,
  categoryId: z.string().min(1),
  amountMinor: z.number().int().positive(),
  occurredOn: date,
  note: z.string().max(200).nullable(),
});

export const listFiltersSchema = z.object({
  type: type.optional(),
  categoryId: z.string().min(1).optional(),
  from: date.optional(),
  to: date.optional(),
  q: z.string().trim().max(100).optional(),
  cursor: z.string().max(80).optional(),
});

export type TransactionInput = z.input<typeof transactionInputSchema>;
export type UpdateTransactionInput = z.input<typeof updateTransactionSchema>;
export type RestoreTransactionInput = z.infer<typeof restoreTransactionSchema>;
export type ListFilters = z.infer<typeof listFiltersSchema>;

type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  return s ? s : undefined;
};

/** Фильтры списка из URL (`?type=&category=&from=&to=&q=`); некорректные значения отбрасываются. */
export function parseListFilters(sp: SearchParams): Omit<ListFilters, 'cursor'> {
  const parsed = listFiltersSchema.omit({ cursor: true }).safeParse({
    type: first(sp.type),
    categoryId: first(sp.category),
    from: first(sp.from),
    to: first(sp.to),
    q: first(sp.q),
  });
  return parsed.success ? parsed.data : {};
}
