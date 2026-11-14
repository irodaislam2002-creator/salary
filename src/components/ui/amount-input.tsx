'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { fieldClasses } from './input';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string;
  onValueChange: (value: string) => void;
  /** Знаков после запятой: UZS — 0, USD — 2 */
  decimals?: 0 | 2;
  /** Цвет суммы: доход / расход */
  tone?: 'income' | 'expense' | 'neutral';
  currencyLabel?: string;
};

/** Оставляет только цифры и один разделитель; ограничивает дробную часть. */
export function sanitizeAmount(raw: string, decimals: 0 | 2): string {
  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  if (decimals === 0) return cleaned.replace(/\D/g, '');
  const [intPart = '', ...rest] = cleaned.replace(/[^\d.]/g, '').split('.');
  if (rest.length === 0) return intPart;
  return `${intPart}.${rest.join('').slice(0, decimals)}`;
}

function group(value: string): string {
  const [int, frac] = value.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac !== undefined ? `${grouped},${frac}` : grouped;
}

/**
 * Крупное поле суммы. Во время ввода хранит «сырое» значение (цифры и точка),
 * на blur показывает с разделителями групп.
 */
export const AmountInput = React.forwardRef<HTMLInputElement, Props>(
  (
    {
      value,
      onValueChange,
      decimals = 0,
      tone = 'neutral',
      currencyLabel,
      className,
      onBlur,
      onFocus,
      ...props
    },
    ref,
  ) => {
    const [focused, setFocused] = React.useState(false);
    const shown = focused ? value.replace('.', ',') : group(value);

    return (
      <div className="relative">
        <input
          ref={ref}
          inputMode={decimals === 0 ? 'numeric' : 'decimal'}
          autoComplete="off"
          placeholder="0"
          value={shown}
          onChange={(e) => onValueChange(sanitizeAmount(e.target.value, decimals))}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            fieldClasses,
            'amount h-16 pr-16 text-3xl font-bold',
            tone === 'income' && 'text-income',
            tone === 'expense' && 'text-expense',
            className,
          )}
          {...props}
        />
        {currencyLabel && (
          <span
            aria-hidden
            className="text-muted pointer-events-none absolute inset-y-0 right-4 flex items-center text-lg font-medium"
          >
            {currencyLabel}
          </span>
        )}
      </div>
    );
  },
);
AmountInput.displayName = 'AmountInput';
