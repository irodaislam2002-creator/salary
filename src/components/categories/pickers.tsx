'use client';

import { Check } from 'lucide-react';
import { CATEGORY_COLORS, CATEGORY_ICON_KEYS, getCategoryIcon } from '@/lib/category-icons';
import { cn } from '@/lib/utils';

export function IconPicker({
  value,
  onChange,
  color,
}: {
  value: string;
  onChange: (v: string) => void;
  color: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Иконка"
      className="neu-inset rounded-field border-line grid max-h-44 grid-cols-6 gap-1.5 overflow-y-auto border p-2 sm:grid-cols-8"
    >
      {CATEGORY_ICON_KEYS.map((key) => {
        const Icon = getCategoryIcon(key);
        const selected = key === value;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={key}
            onClick={() => onChange(key)}
            className={cn(
              'text-muted hover:text-text flex aspect-square items-center justify-center rounded-xl transition-all [&_svg]:size-5',
              selected && 'neu-raised-sm',
            )}
            style={selected ? { color } : undefined}
          >
            <Icon />
          </button>
        );
      })}
    </div>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Цвет" className="flex flex-wrap gap-2.5">
      {CATEGORY_COLORS.map((c) => {
        const selected = c.toUpperCase() === value.toUpperCase();
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={c}
            onClick={() => onChange(c)}
            className={cn(
              'flex size-9 items-center justify-center rounded-full text-white transition-transform',
              selected
                ? 'ring-text ring-offset-bg scale-110 ring-2 ring-offset-2'
                : 'hover:scale-105',
            )}
            style={{ backgroundColor: c }}
          >
            {selected && <Check className="size-4" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}
