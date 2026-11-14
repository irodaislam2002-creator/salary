'use client';

import { ToggleGroup } from 'radix-ui';
import { cn } from '@/lib/utils';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Цвет активного сегмента */
  tone?: 'accent' | 'income' | 'expense';
  icon?: React.ReactNode;
};

const toneActive = {
  accent: 'data-[state=on]:text-accent',
  income: 'data-[state=on]:text-income',
  expense: 'data-[state=on]:text-expense',
} as const;

export function Segmented<T extends string>({
  value,
  onValueChange,
  options,
  'aria-label': ariaLabel,
  className,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentedOption<T>[];
  'aria-label': string;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      // Radix сообщает пустое значение при повторном клике — игнорируем, выбор обязателен
      onValueChange={(v) => v && onValueChange(v as T)}
      aria-label={ariaLabel}
      className={cn(
        'neu-inset rounded-field border-line inline-flex w-full gap-1 border p-1',
        className,
      )}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            'text-muted flex h-10 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-all [&_svg]:size-4',
            'data-[state=on]:neu-raised-sm',
            toneActive[o.tone ?? 'accent'],
          )}
        >
          {o.icon}
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
