'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useAddTransaction } from '@/components/layout/add-transaction';
import { Button } from '@/components/ui/button';
import { Input, fieldClasses } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { addMonths, monthOf, monthRange, todayISO } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { ListFilters } from '@/lib/validators/transaction';

type F = Omit<ListFilters, 'cursor'>;

/** Фильтры списка: состояние хранится в URL (type, category, from, to, q). */
export function TransactionsFilters({ filters }: { filters: F }) {
  const router = useRouter();
  const pathname = usePathname();
  const { categories } = useAddTransaction();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? '');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function apply(next: F) {
    const params = new URLSearchParams();
    if (next.type) params.set('type', next.type);
    if (next.categoryId) params.set('category', next.categoryId);
    if (next.from) params.set('from', next.from);
    if (next.to) params.set('to', next.to);
    if (next.q) params.set('q', next.q);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
  }

  // Поиск с задержкой, чтобы не дёргать сервер на каждый символ
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  function onSearch(value: string) {
    setQ(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ ...filters, q: value.trim() || undefined }), 350);
  }

  const today = todayISO(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
  const thisMonth = monthRange(monthOf(today));
  const prevMonth = monthRange(addMonths(monthOf(today), -1));
  const preset = (r: { from: string; to: string }) =>
    filters.from === r.from && filters.to === r.to;
  const noPeriod = !filters.from && !filters.to;
  const hasAny = !!(filters.type || filters.categoryId || filters.from || filters.to || filters.q);

  const catOptions = categories.filter((c) => !filters.type || c.type === filters.type);

  return (
    <section
      aria-label="Фильтры"
      aria-busy={pending}
      className={cn('mb-6 flex flex-col gap-3', pending && 'opacity-70 transition-opacity')}
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,320px)_1fr]">
        <Segmented
          aria-label="Тип операций"
          value={filters.type ?? 'all'}
          onValueChange={(v) =>
            apply({
              ...filters,
              type: v === 'all' ? undefined : v,
              // категория другого типа больше не подходит
              categoryId:
                v !== 'all' && categories.find((c) => c.id === filters.categoryId)?.type !== v
                  ? undefined
                  : filters.categoryId,
            })
          }
          options={[
            { value: 'all', label: 'Все' },
            { value: 'expense', label: 'Расходы', tone: 'expense' },
            { value: 'income', label: 'Доходы', tone: 'income' },
          ]}
        />
        <div className="relative">
          <Search
            className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Поиск по заметке"
            placeholder="Поиск по заметке"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            className="pl-12"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,260px)_1fr]">
        <select
          aria-label="Категория"
          value={filters.categoryId ?? ''}
          onChange={(e) => apply({ ...filters, categoryId: e.target.value || undefined })}
          className={cn(fieldClasses, 'appearance-none')}
        >
          <option value="">Все категории</option>
          {catOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.isArchived ? ' (архив)' : ''}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-3">
          <Input
            type="date"
            aria-label="Дата от"
            value={filters.from ?? ''}
            max={filters.to}
            onChange={(e) => apply({ ...filters, from: e.target.value || undefined })}
          />
          <Input
            type="date"
            aria-label="Дата до"
            value={filters.to ?? ''}
            min={filters.from}
            onChange={(e) => apply({ ...filters, to: e.target.value || undefined })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: 'Всё время', active: noPeriod, range: { from: undefined, to: undefined } },
          { label: 'Этот месяц', active: preset(thisMonth), range: thisMonth },
          { label: 'Прошлый месяц', active: preset(prevMonth), range: prevMonth },
        ].map((p) => (
          <Button
            key={p.label}
            size="sm"
            variant={p.active ? 'primary' : 'secondary'}
            aria-pressed={p.active}
            onClick={() => apply({ ...filters, ...p.range })}
          >
            {p.label}
          </Button>
        ))}
        {hasAny && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setQ('');
              apply({});
            }}
          >
            <X aria-hidden /> Сбросить
          </Button>
        )}
      </div>
    </section>
  );
}
