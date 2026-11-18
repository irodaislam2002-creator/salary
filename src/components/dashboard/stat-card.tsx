import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { formatMoney } from '@/lib/money';
import type { Delta } from '@/lib/summary-utils';
import { cn } from '@/lib/utils';
import type { Currency } from '@/server/db/schema';

/**
 * Карточка показателя: подпись, значение и дельта к предыдущему периоду.
 * `upIsGood` определяет, какой рост — хороший (доходы/баланс) или плохой (расходы).
 * Цвет дельты не единственный носитель смысла: есть стрелка и текст.
 */
export function StatCard({
  label,
  value,
  currency,
  delta,
  prevLabel,
  upIsGood,
  tone = 'neutral',
  hero = false,
  signed = false,
}: {
  label: string;
  value: number;
  currency: Currency;
  delta: Delta;
  prevLabel: string;
  upIsGood: boolean;
  tone?: 'income' | 'expense' | 'neutral';
  hero?: boolean;
  signed?: boolean;
}) {
  const Icon = delta.direction === 'up' ? ArrowUp : delta.direction === 'down' ? ArrowDown : Minus;
  const good = delta.direction === 'flat' ? null : (delta.direction === 'up') === upIsGood;
  const deltaText =
    delta.direction === 'flat'
      ? 'без изменений'
      : `${delta.percent !== null ? `${Math.abs(delta.percent)}%` : formatMoney(Math.abs(delta.diff), currency)}`;

  return (
    <Card className={cn('@container min-w-0', hero && 'sm:col-span-2 lg:col-span-1')}>
      <h2 className="text-muted text-sm font-medium sm:text-base">{label}</h2>
      <p
        className={cn(
          'amount mt-1 font-bold break-words',
          // размер зависит от ширины самой карточки, чтобы крупные суммы в сумах не переносились
          hero ? 'text-[clamp(1.375rem,7cqw,2.5rem)]' : 'text-[clamp(1.25rem,6cqw,1.875rem)]',
          tone === 'income' && 'text-income',
          tone === 'expense' && 'text-expense',
        )}
      >
        {formatMoney(value, currency, { sign: signed })}
      </p>
      <p className="text-muted mt-2 flex flex-wrap items-center gap-x-1.5 text-sm">
        <span
          className={cn(
            'inline-flex items-center gap-0.5 font-semibold',
            good === true && 'text-income',
            good === false && 'text-expense',
          )}
        >
          <Icon className="size-4" aria-hidden />
          {deltaText}
        </span>
        <span>к периоду «{prevLabel}»</span>
      </p>
    </Card>
  );
}
