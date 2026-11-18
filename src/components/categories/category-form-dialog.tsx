'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { CATEGORY_COLORS } from '@/lib/category-icons';
import { createCategorySchema } from '@/lib/validators/category';
import { createCategoryAction, updateCategoryAction } from '@/server/actions/categories';
import type { TransactionType } from '@/server/db/schema';
import { CategoryBadge } from './category-badge';
import { ColorPicker, IconPicker } from './pickers';

export type EditableCategory = {
  id: string;
  type: TransactionType;
  name: string;
  icon: string;
  color: string;
  txCount: number;
};

/** Диалог создания/редактирования категории (модалка на десктопе, bottom sheet на мобильных). */
export function CategoryFormDialog({
  open,
  onOpenChange,
  type,
  category,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: TransactionType;
  category?: EditableCategory | null;
}) {
  // Форма монтируется заново при каждом открытии (key), поэтому начальные значения берутся из props
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={category ? 'Редактировать категорию' : 'Новая категория'}
      description={type === 'expense' ? 'Категория расходов' : 'Категория доходов'}
    >
      {open && (
        <Form
          key={category?.id ?? 'new'}
          type={type}
          category={category ?? null}
          onDone={() => onOpenChange(false)}
        />
      )}
    </ResponsiveDialog>
  );
}

function Form({
  type,
  category,
  onDone,
}: {
  type: TransactionType;
  category: EditableCategory | null;
  onDone: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'tag');
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[type === 'income' ? 0 : 8]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = createCategorySchema.safeParse({ type, name, icon, color });
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      setErrors(fe);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const res = category
        ? await updateCategoryAction({ id: category.id, ...parsed.data, type: undefined })
        : await createCategoryAction(parsed.data);
      if (!res.ok) {
        setErrors(res.fieldErrors ?? { _: res.error });
        if (!res.fieldErrors) toast.error(res.error);
        return;
      }
      toast.success(category ? 'Категория обновлена' : 'Категория создана');
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div className="flex items-center gap-3">
        <CategoryBadge icon={icon} color={color} className="size-14" />
        <Field label="Название" htmlFor="cat-name" error={errors.name} className="flex-1">
          <Input
            id="cat-name"
            value={name}
            maxLength={40}
            autoFocus
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'cat-name-error' : undefined}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например, Кафе"
          />
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Иконка</span>
        <IconPicker value={icon} onChange={setIcon} color={color} />
        {errors.icon && (
          <p role="alert" className="text-danger text-sm">
            {errors.icon}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Цвет</span>
        <ColorPicker value={color} onChange={setColor} />
      </div>
      {errors._ && (
        <p role="alert" className="text-danger text-sm">
          {errors._}
        </p>
      )}
      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" variant="primary" className="flex-1" loading={pending}>
          {category ? 'Сохранить' : 'Создать'}
        </Button>
      </div>
    </form>
  );
}
