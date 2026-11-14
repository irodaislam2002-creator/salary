'use client';

import { ArrowDown, ArrowUp, Inbox, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Brand } from '@/components/layout/brand';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { AmountInput } from '@/components/ui/amount-input';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input } from '@/components/ui/input';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-4">
      <CardTitle>{title}</CardTitle>
      {children}
    </Card>
  );
}

export function Showcase() {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [usd, setUsd] = useState('');
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 p-4 pb-16 lg:p-8">
      <header className="flex items-center justify-between">
        <Brand />
        <ThemeToggle />
      </header>
      <h1 className="text-3xl font-extrabold">UI-kit</h1>

      <Section title="Цвета">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Акцент', 'bg-accent text-on-accent'],
            ['Доход', 'bg-income text-bg'],
            ['Расход', 'bg-expense text-bg'],
            ['Ошибка', 'bg-danger text-bg'],
          ].map(([n, c]) => (
            <div key={n} className={`rounded-field p-4 text-center font-semibold ${c}`}>
              {n}
            </div>
          ))}
        </div>
        <div className="amount flex flex-wrap gap-4 text-2xl font-bold">
          <span className="text-income flex items-center gap-1">
            <ArrowUp className="size-5" aria-hidden />
            +5 000 000 сум
          </span>
          <span className="text-expense flex items-center gap-1">
            <ArrowDown className="size-5" aria-hidden />
            −1 250 000 сум
          </span>
        </div>
      </Section>

      <Section title="Кнопки">
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Основная</Button>
          <Button variant="secondary">Вторичная</Button>
          <Button variant="ghost">Призрачная</Button>
          <Button variant="danger">Удалить</Button>
          <Button variant="primary" loading>
            Загрузка
          </Button>
          <Button variant="primary" disabled>
            Недоступна
          </Button>
          <Button variant="secondary" size="icon" aria-label="Добавить">
            <Plus />
          </Button>
        </div>
      </Section>

      <Section title="Поля и переключатель">
        <Segmented
          aria-label="Тип транзакции"
          value={type}
          onValueChange={setType}
          options={[
            { value: 'expense', label: 'Расход', tone: 'expense', icon: <ArrowDown /> },
            { value: 'income', label: 'Доход', tone: 'income', icon: <ArrowUp /> },
          ]}
        />
        <Field label="Сумма (UZS, без копеек)" htmlFor="amount-uzs">
          <AmountInput
            id="amount-uzs"
            value={amount}
            onValueChange={setAmount}
            decimals={0}
            tone={type}
            currencyLabel="сум"
          />
        </Field>
        <Field label="Сумма (USD, 2 знака)" htmlFor="amount-usd">
          <AmountInput
            id="amount-usd"
            value={usd}
            onValueChange={setUsd}
            decimals={2}
            tone={type}
            currencyLabel="$"
          />
        </Field>
        <Field label="Заметка" htmlFor="note" hint="Необязательно">
          <Input id="note" placeholder="Например, обед в кафе" />
        </Field>
        <Field label="С ошибкой" htmlFor="err" error="Введите значение">
          <Input id="err" aria-invalid="true" aria-describedby="err-error" />
        </Field>
      </Section>

      <Section title="Модалка / bottom sheet и тосты">
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setOpen(true)}>
            Открыть
          </Button>
          <Button onClick={() => toast.success('Транзакция сохранена')}>Тост</Button>
          <Button
            onClick={() =>
              toast('Транзакция удалена', { action: { label: 'Отменить', onClick: () => {} } })
            }
          >
            Тост с Undo
          </Button>
        </div>
        <ResponsiveDialog
          open={open}
          onOpenChange={setOpen}
          title="Пример окна"
          description="Модалка на десктопе (≥ 1024px), bottom sheet на мобильных."
        >
          <div className="flex flex-col gap-4">
            <Field label="Название" htmlFor="dlg-name">
              <Input id="dlg-name" />
            </Field>
            <Button variant="primary" size="lg" onClick={() => setOpen(false)}>
              Сохранить
            </Button>
          </div>
        </ResponsiveDialog>
      </Section>

      <Section title="Skeleton и пустое состояние">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
        <EmptyState
          icon={<Inbox />}
          title="Пока нет транзакций"
          description="Добавьте первую транзакцию, чтобы увидеть статистику."
          action={<Button variant="primary">Добавить первую транзакцию</Button>}
        />
      </Section>
    </div>
  );
}
