'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/money';
import type { DonutSlice } from '@/lib/summary-utils';
import type { Currency } from '@/server/db/schema';
import { PieChart as PieIcon } from 'lucide-react';

function sliceHref(s: DonutSlice, range: { from: string; to: string }) {
  const p = new URLSearchParams({ type: 'expense', from: range.from, to: range.to });
  if (s.categoryId) p.set('category', s.categoryId);
  return `/transactions?${p.toString()}`;
}

/**
 * Расходы по категориям: кольцо + легенда с названиями, суммами и долями.
 * Цвет — цвет категории (идентичность сущности), легенда дублирует смысл текстом.
 * Сегмент и строка легенды ведут в /transactions с нужным фильтром.
 */
export function ExpenseDonut({
  slices,
  total,
  currency,
  range,
}: {
  slices: DonutSlice[];
  total: number;
  currency: Currency;
  range: { from: string; to: string };
}) {
  const router = useRouter();

  if (slices.length === 0) {
    return (
      <Card>
        <CardTitle>Расходы по категориям</CardTitle>
        <EmptyState
          icon={<PieIcon />}
          title="Нет расходов за период"
          description="Добавьте расход, и здесь появится разбивка по категориям."
        />
      </Card>
    );
  }

  const summary = slices
    .map((s) => `${s.name} — ${formatMoney(s.total, currency)} (${Math.round(s.share * 100)}%)`)
    .join('; ');

  return (
    <Card>
      <CardTitle>Расходы по категориям</CardTitle>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-center gap-6">
        <div
          className="relative mx-auto h-[220px] w-[220px]"
          role="img"
          aria-label={`Расходы по категориям: ${summary}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="total"
                nameKey="name"
                innerRadius={72}
                outerRadius={105}
                paddingAngle={0}
                stroke="var(--surface)"
                strokeWidth={2}
                isAnimationActive={false}
                onClick={(_, i) => router.push(sliceHref(slices[i], range))}
              >
                {slices.map((s) => (
                  <Cell
                    key={s.categoryId ?? 'other'}
                    fill={s.color ?? 'var(--chart-other)'}
                    cursor="pointer"
                    tabIndex={-1}
                  />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  const s = active ? (payload?.[0]?.payload as DonutSlice | undefined) : undefined;
                  if (!s) return null;
                  return (
                    <div className="glass rounded-field text-text px-3 py-2 text-sm">
                      <p className="font-semibold">{s.name}</p>
                      <p className="amount">
                        {formatMoney(s.total, currency)} · {Math.round(s.share * 100)}%
                      </p>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
            <span className="text-muted text-xs">Всего</span>
            <span className="amount text-sm leading-tight font-bold break-words">
              {formatMoney(total, currency)}
            </span>
          </div>
        </div>

        <ul className="flex flex-col gap-1">
          {slices.map((s) => (
            <li key={s.categoryId ?? 'other'}>
              <Link
                href={sliceHref(s, range)}
                className="hover:bg-accent-soft rounded-field flex items-center gap-3 px-2 py-2"
              >
                <span
                  aria-hidden
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color ?? 'var(--chart-other)' }}
                />
                <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                <span className="amount shrink-0 text-sm font-semibold">
                  {formatMoney(s.total, currency)}
                </span>
                <span className="text-muted w-10 shrink-0 text-right text-sm">
                  {Math.round(s.share * 100)}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
