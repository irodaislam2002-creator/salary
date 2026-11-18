'use client';

import { Archive, ArchiveRestore, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Segmented } from '@/components/ui/segmented';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { restoreCategoryAction } from '@/server/actions/categories';
import type { CategoryWithStats } from '@/server/services/categories';
import type { Currency, TransactionType } from '@/server/db/schema';
import { CategoryBadge } from './category-badge';
import { CategoryFormDialog, type EditableCategory } from './category-form-dialog';
import { DeleteCategoryDialog, type DeleteTarget, plural } from './delete-category-dialog';

type Props = {
  initialTab: TransactionType;
  currency: Currency;
  data: Record<TransactionType, CategoryWithStats[]>;
};

export function CategoriesView({ initialTab, currency, data }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TransactionType>(initialTab);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EditableCategory | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const [pending, startTransition] = useTransition();

  const list = data[tab];
  const active = list.filter((c) => !c.isArchived);
  const archived = list.filter((c) => c.isArchived);

  function changeTab(next: TransactionType) {
    setTab(next);
    window.history.replaceState(null, '', `?tab=${next}`);
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function restore(id: string) {
    startTransition(async () => {
      const res = await restoreCategoryAction({ id });
      if (res.ok) {
        toast.success('Категория восстановлена');
        router.refresh();
      } else toast.error(res.error);
    });
  }

  const amountTone = tab === 'income' ? 'text-income' : 'text-expense';

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          aria-label="Тип категорий"
          value={tab}
          onValueChange={changeTab}
          className="sm:max-w-xs"
          options={[
            { value: 'expense', label: 'Расходы', tone: 'expense' },
            { value: 'income', label: 'Доходы', tone: 'income' },
          ]}
        />
        <Button variant="primary" onClick={openCreate}>
          <Plus aria-hidden /> Новая категория
        </Button>
      </div>

      {active.length === 0 && archived.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Tags />}
            title="Пока нет категорий"
            description="Создайте первую категорию, чтобы раскладывать по ним операции."
            action={
              <Button variant="primary" onClick={openCreate}>
                <Plus aria-hidden /> Создать категорию
              </Button>
            }
          />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {active.map((c) => (
            <li key={c.id}>
              <Card className="flex items-center gap-3 p-4 sm:p-4">
                <CategoryBadge icon={c.icon} color={c.color} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.name}</p>
                  <p className="text-muted text-sm">
                    {c.txCount} {plural(c.txCount, ['операция', 'операции', 'операций'])}
                  </p>
                  <p className={cn('amount text-sm font-semibold', amountTone)}>
                    {formatMoney(c.monthTotalMinor, currency)}
                    <span className="text-muted font-normal"> · за месяц</span>
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10"
                    aria-label={`Редактировать «${c.name}»`}
                    onClick={() => {
                      setEditing(c);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-danger size-10"
                    aria-label={`Удалить «${c.name}»`}
                    onClick={() => setDeleting(c)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {archived.length > 0 && (
        <section className="mt-8" aria-labelledby="archived-title">
          <h2 id="archived-title" className="text-muted mb-3 flex items-center gap-2 font-semibold">
            <Archive className="size-4" aria-hidden /> Архив
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {archived.map((c) => (
              <li
                key={c.id}
                className="neu-inset rounded-card flex items-center gap-3 p-3 opacity-80"
              >
                <CategoryBadge icon={c.icon} color={c.color} className="size-10" />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => restore(c.id)}
                  aria-label={`Восстановить «${c.name}»`}
                >
                  <ArchiveRestore aria-hidden /> Вернуть
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-danger size-10"
                  aria-label={`Удалить «${c.name}»`}
                  onClick={() => setDeleting(c)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        type={tab}
        category={editing}
      />
      <DeleteCategoryDialog
        target={deleting}
        options={active
          .filter((c) => c.id !== deleting?.id)
          .map((c) => ({ id: c.id, name: c.name }))}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
