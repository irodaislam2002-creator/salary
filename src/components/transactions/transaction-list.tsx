'use client';

import { ReceiptText, Trash2 } from 'lucide-react';
import { useOptimistic, useRef, useState, useTransition } from 'react';
import { CategoryBadge } from '@/components/categories/category-badge';
import { useAddTransaction } from '@/components/layout/add-transaction';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { dayLabel } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { ListFilters } from '@/lib/validators/transaction';
import { loadMoreTransactionsAction } from '@/server/actions/transactions';
import type { DayTotals, TransactionRow } from '@/server/services/transactions';
import { deleteWithUndo } from './use-delete-transaction';

type Page = { rows: TransactionRow[]; nextCursor: string | null; dayTotals: DayTotals };
type Totals = { income: number; expense: number; count: number };

export function TransactionList({
  filters,
  initial,
  totals,
  today,
}: {
  filters: Omit<ListFilters, 'cursor'>;
  initial: Page;
  totals: Totals;
  today: string;
}) {
  const { currency, edit } = useAddTransaction();
  const [rows, setRows] = useState(initial.rows);
  const [dayTotals, setDayTotals] = useState(initial.dayTotals);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loadingMore, startMore] = useTransition();
  const [, startDelete] = useTransition();
  const [visible, removeOptimistic] = useOptimistic(rows, (state, id: string) =>
    state.filter((r) => r.id !== id),
  );

  const hasFilters = Object.values(filters).some(Boolean);

  function loadMore() {
    if (!cursor) return;
    startMore(async () => {
      const res = await loadMoreTransactionsAction({ ...filters, cursor });
      if (!res.ok) return;
      const { rows: more, nextCursor, dayTotals: dt } = res.data;
      setRows((r) => [...r, ...more.filter((m) => !r.some((x) => x.id === m.id))]);
      setDayTotals((d) => ({ ...d, ...dt }));
      setCursor(nextCursor);
    });
  }

  function remove(id: string) {
    startDelete(async () => {
      removeOptimistic(id);
      await deleteWithUndo(id);
    });
  }

  if (totals.count === 0) {
    return (
      <Card>
        <EmptyState
          icon={<ReceiptText />}
          title={hasFilters ? 'Ничего не найдено' : 'Пока нет операций'}
          description={
            hasFilters
              ? 'Измените или сбросьте фильтры.'
              : 'Нажмите «+» (или клавишу N), чтобы добавить первую операцию.'
          }
        />
      </Card>
    );
  }

  // Группировка по дням (порядок уже новый → старый)
  const groups: { date: string; rows: TransactionRow[] }[] = [];
  for (const r of visible) {
    const g = groups[groups.length - 1];
    if (g && g.date === r.occurredOn) g.rows.push(r);
    else groups.push({ date: r.occurredOn, rows: [r] });
  }

  return (
    <>
      <dl className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:text-center">
        <Summary label="Доходы" tone="income" value={formatMoney(totals.income, currency)} />
        <Summary label="Расходы" tone="expense" value={formatMoney(totals.expense, currency)} />
        <Summary
          label="Разница"
          tone="neutral"
          value={formatMoney(totals.income - totals.expense, currency, { sign: true })}
        />
      </dl>

      <div className="flex flex-col gap-6">
        {groups.map((g) => {
          const t = dayTotals[g.date];
          return (
            <section key={g.date} aria-label={dayLabel(g.date, today)}>
              <header className="mb-2 flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-muted font-semibold">{dayLabel(g.date, today)}</h2>
                {t && (
                  <p className="amount flex gap-3 text-sm font-semibold">
                    {t.income > 0 && (
                      <span className="text-income">+{formatMoney(t.income, currency)}</span>
                    )}
                    {t.expense > 0 && (
                      <span className="text-expense">−{formatMoney(t.expense, currency)}</span>
                    )}
                  </p>
                )}
              </header>
              <Card className="divide-line divide-y p-0 sm:p-0">
                {g.rows.map((r) => (
                  <Row
                    key={r.id}
                    row={r}
                    currency={currency}
                    onEdit={() =>
                      edit({
                        id: r.id,
                        type: r.type,
                        amountMinor: r.amountMinor,
                        categoryId: r.categoryId,
                        occurredOn: r.occurredOn,
                        note: r.note,
                      })
                    }
                    onDelete={() => remove(r.id)}
                  />
                ))}
              </Card>
            </section>
          );
        })}
      </div>

      {cursor && (
        <div className="mt-6 flex justify-center">
          <Button onClick={loadMore} loading={loadingMore}>
            Показать ещё
          </Button>
        </div>
      )}
    </>
  );
}

function Summary({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'income' | 'expense' | 'neutral';
}) {
  return (
    <div className="neu-raised-sm rounded-field flex min-w-0 items-baseline justify-between gap-3 px-4 py-3 sm:block sm:px-2">
      <dt className="text-muted text-xs sm:text-sm">{label}</dt>
      <dd
        className={cn(
          'amount text-base font-bold break-words sm:truncate sm:text-lg',
          tone === 'income' && 'text-income',
          tone === 'expense' && 'text-expense',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

const SWIPE_THRESHOLD = 90;

function Row({
  row,
  currency,
  onEdit,
  onDelete,
}: {
  row: TransactionRow;
  currency: 'UZS' | 'USD';
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const moved = useRef(false);

  const signed = row.type === 'income' ? row.amountMinor : -row.amountMinor;

  return (
    <div className="relative overflow-hidden first:rounded-t-[inherit] last:rounded-b-[inherit]">
      {/* Фон свайпа (только мобильные) */}
      <div
        aria-hidden
        className="bg-danger/90 absolute inset-y-0 right-0 flex w-full items-center justify-end pr-6 text-white lg:hidden"
      >
        <Trash2 className="size-5" />
      </div>
      <div
        className="bg-surface relative flex items-center gap-3 p-3 sm:p-4"
        style={{
          transform: `translateX(${dx}px)`,
          transition: dragging ? 'none' : 'transform 0.2s',
          touchAction: 'pan-y',
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== 'touch') return;
          start.current = { x: e.clientX, y: e.clientY, active: true };
          setDragging(true);
          moved.current = false;
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s?.active) return;
          const delta = e.clientX - s.x;
          if (Math.abs(delta) > 8) moved.current = true;
          setDx(Math.min(0, Math.max(-140, delta)));
        }}
        onPointerUp={() => {
          const s = start.current;
          if (!s) return;
          s.active = false;
          setDragging(false);
          if (dx <= -SWIPE_THRESHOLD) onDelete();
          else setDx(0);
        }}
        onPointerCancel={() => {
          if (start.current) start.current.active = false;
          setDragging(false);
          setDx(0);
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (!moved.current) onEdit();
          }}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="sr-only">Изменить операцию: </span>
          <CategoryBadge icon={row.categoryIcon} color={row.categoryColor} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{row.categoryName}</span>
            {row.note && <span className="text-muted block truncate text-sm">{row.note}</span>}
          </span>
          <span
            className={cn(
              'amount shrink-0 font-bold',
              row.type === 'income' ? 'text-income' : 'text-expense',
            )}
          >
            {formatMoney(signed, currency, { sign: true })}
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="text-danger hidden size-10 lg:inline-flex"
          aria-label="Удалить операцию"
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}
