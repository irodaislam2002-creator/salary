'use client';

import { BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { monthLabel, monthShort } from '@/lib/dates';
import { formatCompact, formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { Currency } from '@/server/db/schema';
import type { MonthPoint } from '@/server/services/summary';

const toggle = 'inline-flex h-9 items-center rounded-xl px-3 text-sm font-semibold';

/**
 * Доходы и расходы по месяцам. Столбцы ≤ 24px, скругление 4px сверху, зазор 2px между сериями,
 * сетка — тонкие сплошные линии. Легенда всегда есть (две серии), значения — в подсказке и таблице.
 */
export function MonthlyBars({
  data,
  currency,
  range,
  baseHref,
}: {
  data: MonthPoint[];
  currency: Currency;
  range: 6 | 12;
  /** Адрес дашборда с параметрами периода, к которому добавляется `range` */
  baseHref: string;
}) {
  const hasData = data.some((d) => d.income > 0 || d.expense > 0);
  const chartData = data.map((d) => ({ ...d, label: monthShort(d.month) }));

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>Динамика по месяцам</CardTitle>
        <nav aria-label="Число месяцев" className="neu-inset rounded-field flex p-1">
          {([6, 12] as const).map((n) => (
            <Link
              key={n}
              href={`${baseHref}${n === 12 ? '&range=12' : ''}`}
              aria-current={range === n ? 'true' : undefined}
              className={cn(toggle, range === n ? 'neu-raised-sm text-accent' : 'text-muted')}
            >
              {n} мес
            </Link>
          ))}
        </nav>
      </div>

      {!hasData ? (
        <EmptyState
          icon={<BarChart3 />}
          title="Пока нет данных"
          description="Динамика появится, когда будут операции хотя бы за один месяц."
        />
      ) : (
        <>
          <ul className="text-muted mt-3 flex gap-5 text-sm" aria-label="Легенда">
            <li className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-3 rounded-sm"
                style={{ background: 'var(--chart-income)' }}
              />
              Доходы
            </li>
            <li className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-3 rounded-sm"
                style={{ background: 'var(--chart-expense)' }}
              />
              Расходы
            </li>
          </ul>

          <div
            className="mt-3 h-[260px] w-full"
            role="img"
            aria-label={`Доходы и расходы по месяцам, ${data.length} мес. Данные — в таблице ниже.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                barGap={2}
              >
                <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.35} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <YAxis
                  width={64}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  tickFormatter={(v: number) => formatCompact(v, currency)}
                />
                <Tooltip
                  cursor={{ fill: 'var(--accent-soft)' }}
                  content={({ active, payload }) => {
                    const p = active
                      ? (payload?.[0]?.payload as MonthPoint | undefined)
                      : undefined;
                    if (!p) return null;
                    return (
                      <div className="glass rounded-field text-text px-3 py-2 text-sm">
                        <p className="font-semibold">{monthLabel(p.month)}</p>
                        <p className="amount">
                          <span style={{ color: 'var(--text-muted)' }}>Доходы: </span>
                          {formatMoney(p.income, currency)}
                        </p>
                        <p className="amount">
                          <span style={{ color: 'var(--text-muted)' }}>Расходы: </span>
                          {formatMoney(p.expense, currency)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="income"
                  name="Доходы"
                  fill="var(--chart-income)"
                  maxBarSize={24}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="expense"
                  name="Расходы"
                  fill="var(--chart-expense)"
                  maxBarSize={24}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <details className="mt-3">
            <summary className="text-muted cursor-pointer text-sm">Показать таблицей</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted">
                  <tr>
                    <th scope="col" className="py-1 pr-3 font-medium">
                      Месяц
                    </th>
                    <th scope="col" className="py-1 pr-3 text-right font-medium">
                      Доходы
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Расходы
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((d) => (
                    <tr key={d.month} className="border-line/40 border-t">
                      <th scope="row" className="py-1 pr-3 font-normal">
                        {monthLabel(d.month)}
                      </th>
                      <td className="amount py-1 pr-3 text-right">
                        {formatMoney(d.income, currency)}
                      </td>
                      <td className="amount py-1 text-right">{formatMoney(d.expense, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Card>
  );
}
