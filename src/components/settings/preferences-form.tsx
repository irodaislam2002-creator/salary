'use client';

import { TriangleAlert } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useState, useSyncExternalStore, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { formatMoney } from '@/lib/money';
import { updatePreferencesAction } from '@/server/actions/settings';
import type { Currency } from '@/server/db/schema';

const subscribe = () => () => {};

export function PreferencesForm({
  currency: savedCurrency,
  weekStartsOn: savedWeek,
}: {
  currency: Currency;
  weekStartsOn: 0 | 1;
}) {
  const [currency, setCurrency] = useState<Currency>(savedCurrency);
  const [week, setWeek] = useState<'0' | '1'>(String(savedWeek) as '0' | '1');
  const [pending, startTransition] = useTransition();
  const { theme = 'system', setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const currencyChanged = currency !== savedCurrency;
  const dirty = currencyChanged || Number(week) !== savedWeek;

  function save() {
    startTransition(async () => {
      const res = await updatePreferencesAction({ currency, weekStartsOn: Number(week) });
      if (res.ok) toast.success('Настройки сохранены');
      else toast.error(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span id="currency-label" className="text-sm font-medium">
          Валюта
        </span>
        <Segmented
          aria-label="Валюта"
          value={currency}
          onValueChange={setCurrency}
          options={[
            { value: 'UZS', label: 'Сум (UZS)' },
            { value: 'USD', label: 'Доллар (USD)' },
          ]}
        />
        {currencyChanged && (
          <p role="note" className="rounded-field bg-expense-soft text-text flex gap-3 p-3 text-sm">
            <TriangleAlert className="text-expense mt-0.5 size-5 shrink-0" aria-hidden />
            <span>
              Суммы <b>не конвертируются</b>: числа останутся прежними, поменяется только формат.
              Например, {formatMoney(500_000_000, savedCurrency)} превратится в{' '}
              {formatMoney(500_000_000, currency)}.
            </span>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Первый день недели</span>
        <Segmented
          aria-label="Первый день недели"
          value={week}
          onValueChange={setWeek}
          options={[
            { value: '1', label: 'Понедельник' },
            { value: '0', label: 'Воскресенье' },
          ]}
        />
      </div>

      <div>
        <Button variant="primary" onClick={save} loading={pending} disabled={!dirty}>
          Сохранить
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Тема оформления</span>
        <Segmented
          aria-label="Тема оформления"
          value={(mounted ? theme : 'system') as 'system' | 'light' | 'dark'}
          onValueChange={setTheme}
          options={[
            { value: 'system', label: 'Системная' },
            { value: 'light', label: 'Светлая' },
            { value: 'dark', label: 'Тёмная' },
          ]}
        />
        <p className="text-muted text-sm">Тема применяется сразу и хранится на этом устройстве.</p>
      </div>
    </div>
  );
}
