import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { monthOf } from '@/lib/dates';
import { addMonths } from '@/lib/dates';
import { periodQuery, shiftPeriod, type Period } from '@/lib/period';
import { cn } from '@/lib/utils';

const navBtn =
  'neu-raised-sm neu-press text-text hover:text-accent flex size-11 items-center justify-center rounded-full';
const chip =
  'rounded-field inline-flex h-10 items-center px-4 text-sm font-medium transition-colors';

/** Выбор периода: месяц ‹ ›, пресеты «Этот/Прошлый месяц», «Год». Период хранится в URL. */
export function PeriodSelector({
  period,
  today,
  range,
}: {
  period: Period;
  today: string;
  range: 6 | 12;
}) {
  const href = (q: string) => `/dashboard?${q}${range === 12 ? '&range=12' : ''}`;
  const thisMonth = monthOf(today);
  const presets = [
    {
      label: 'Этот месяц',
      q: `m=${thisMonth}`,
      active: period.kind === 'month' && period.key === thisMonth,
    },
    {
      label: 'Прошлый месяц',
      q: `m=${addMonths(thisMonth, -1)}`,
      active: period.kind === 'month' && period.key === addMonths(thisMonth, -1),
    },
    { label: 'Год', q: `y=${thisMonth.slice(0, 4)}`, active: period.kind === 'year' },
  ];

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <Link
          href={href(periodQuery(shiftPeriod(period, -1)))}
          className={navBtn}
          aria-label="Предыдущий период"
        >
          <ChevronLeft aria-hidden />
        </Link>
        <p aria-live="polite" className="min-w-40 text-center text-lg font-bold">
          {period.label}
        </p>
        <Link
          href={href(periodQuery(shiftPeriod(period, 1)))}
          className={navBtn}
          aria-label="Следующий период"
        >
          <ChevronRight aria-hidden />
        </Link>
      </div>
      <nav aria-label="Быстрый выбор периода" className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <Link
            key={p.label}
            href={href(p.q)}
            aria-current={p.active ? 'true' : undefined}
            className={cn(
              chip,
              p.active
                ? 'bg-accent text-on-accent shadow-[var(--neu-raised-sm)]'
                : 'neu-raised-sm text-text hover:text-accent',
            )}
          >
            {p.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
