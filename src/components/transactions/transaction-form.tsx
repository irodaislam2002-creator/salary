'use client';

import { Trash2 } from 'lucide-react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { CategoryBadge } from '@/components/categories/category-badge';
import { AmountInput } from '@/components/ui/amount-input';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { todayISO } from '@/lib/dates';
import { CURRENCY_META, minorToInput } from '@/lib/money';
import { cn } from '@/lib/utils';
import { transactionInputSchema } from '@/lib/validators/transaction';
import { createTransactionAction, updateTransactionAction } from '@/server/actions/transactions';
import type { Currency, TransactionType } from '@/server/db/schema';
import type { FormCategory } from '@/server/queries/categories';
import { deleteWithUndo } from './use-delete-transaction';

export type EditableTransaction = {
  id: string;
  type: TransactionType;
  amountMinor: number;
  categoryId: string;
  occurredOn: string;
  note: string | null;
};

export function TransactionForm({
  currency,
  categories,
  transaction,
  onDone,
}: {
  currency: Currency;
  categories: FormCategory[];
  transaction: EditableTransaction | null;
  onDone: () => void;
}) {
  const meta = CURRENCY_META[currency];
  const [type, setType] = useState<TransactionType>(transaction?.type ?? 'expense');
  const [amount, setAmount] = useState(
    transaction ? minorToInput(transaction.amountMinor, currency) : '',
  );
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? '');
  // «Сегодня» берём из часового пояса устройства
  const [date, setDate] = useState(
    transaction?.occurredOn ??
      todayISO(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone),
  );
  const [note, setNote] = useState(transaction?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  // В выборе: неархивные категории нужного типа + текущая категория редактируемой операции
  const options = categories.filter(
    (c) => c.type === type && (!c.isArchived || c.id === transaction?.categoryId),
  );

  function changeType(next: TransactionType) {
    setType(next);
    // категория другого типа не подходит
    if (!categories.some((c) => c.id === categoryId && c.type === next)) setCategoryId('');
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { type, amount, categoryId, occurredOn: date, note };
    const parsed = transactionInputSchema.safeParse(payload);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      setErrors(fe);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const res = transaction
        ? await updateTransactionAction({ id: transaction.id, ...payload })
        : await createTransactionAction(payload);
      if (!res.ok) {
        setErrors(res.fieldErrors ?? { _: res.error });
        return;
      }
      toast.success(transaction ? 'Изменения сохранены' : 'Операция добавлена');
      onDone();
    });
  }

  function remove() {
    if (!transaction) return;
    startTransition(async () => {
      await deleteWithUndo(transaction.id, onDone);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Segmented
        aria-label="Тип операции"
        value={type}
        onValueChange={changeType}
        options={[
          { value: 'expense', label: 'Расход', tone: 'expense' },
          { value: 'income', label: 'Доход', tone: 'income' },
        ]}
      />

      <Field label="Сумма" htmlFor="tx-amount" error={errors.amount}>
        <AmountInput
          id="tx-amount"
          value={amount}
          onValueChange={setAmount}
          decimals={meta.decimals}
          tone={type}
          currencyLabel={meta.symbol}
          autoFocus
          aria-invalid={!!errors.amount}
          aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <span id="tx-cat-label" className="text-sm font-medium">
          Категория
        </span>
        {options.length === 0 ? (
          <p className="text-muted text-sm">
            Нет категорий этого типа — создайте их в разделе «Категории».
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-labelledby="tx-cat-label"
            className="grid max-h-44 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-4"
          >
            {options.map((c) => {
              const selected = c.id === categoryId;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCategoryId(c.id)}
                  className={cn(
                    'rounded-field flex flex-col items-center gap-1.5 p-2 text-center text-xs font-medium transition-all',
                    selected ? 'neu-inset border-accent border' : 'neu-raised-sm',
                  )}
                >
                  <CategoryBadge icon={c.icon} color={c.color} className="size-9" />
                  <span className="line-clamp-1 w-full">{c.name}</span>
                </button>
              );
            })}
          </div>
        )}
        {errors.categoryId && (
          <p role="alert" className="text-danger text-sm">
            {errors.categoryId}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Дата" htmlFor="tx-date" error={errors.occurredOn}>
          <Input
            id="tx-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.occurredOn}
          />
        </Field>
        <Field label="Заметка" htmlFor="tx-note" error={errors.note}>
          <Input
            id="tx-note"
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Необязательно"
            aria-invalid={!!errors.note}
          />
        </Field>
      </div>

      {errors._ && (
        <p role="alert" className="text-danger text-sm">
          {errors._}
        </p>
      )}

      <div className="flex gap-3">
        {transaction && (
          <Button
            variant="danger"
            size="icon"
            aria-label="Удалить операцию"
            disabled={pending}
            onClick={remove}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" variant="primary" className="flex-1" loading={pending}>
          {transaction ? 'Сохранить' : 'Добавить'}
        </Button>
      </div>
    </form>
  );
}
