'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { archiveCategoryAction, deleteCategoryAction } from '@/server/actions/categories';
import { fieldClasses } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type DeleteTarget = { id: string; name: string; txCount: number };
export type ReassignOption = { id: string; name: string };

/**
 * Удаление категории. Нет операций — просто удалить.
 * Есть операции — выбрать: архивировать или перенести в другую категорию того же типа и удалить.
 */
export function DeleteCategoryDialog({
  target,
  options,
  onClose,
}: {
  target: DeleteTarget | null;
  /** Неархивные категории того же типа (без самой удаляемой) */
  options: ReassignOption[];
  onClose: () => void;
}) {
  return (
    <ResponsiveDialog
      open={!!target}
      onOpenChange={(o) => !o && onClose()}
      title="Удалить категорию?"
      description={target ? `«${target.name}»` : undefined}
    >
      {target && <Body key={target.id} target={target} options={options} onClose={onClose} />}
    </ResponsiveDialog>
  );
}

function Body({
  target,
  options,
  onClose,
}: {
  target: DeleteTarget;
  options: ReassignOption[];
  onClose: () => void;
}) {
  const [reassignTo, setReassignTo] = useState(options[0]?.id ?? '');
  const [pending, startTransition] = useTransition();
  const hasTx = target.txCount > 0;

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) {
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        toast.error(res.error ?? 'Не удалось выполнить действие');
        return;
      }
      toast.success(okMsg);
      onClose();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {!hasTx ? (
        <p className="text-muted">У категории нет операций. Её можно удалить безвозвратно.</p>
      ) : (
        <>
          <p className="text-muted">
            У категории {target.txCount}{' '}
            {plural(target.txCount, ['операция', 'операции', 'операций'])}. Архивная категория
            скрывается из выбора, но её история сохраняется. Или перенесите операции в другую
            категорию и удалите эту.
          </p>
          <div className="flex flex-col gap-2">
            <label htmlFor="reassign" className="text-sm font-medium">
              Перенести операции в
            </label>
            <select
              id="reassign"
              value={reassignTo}
              onChange={(e) => setReassignTo(e.target.value)}
              disabled={options.length === 0}
              className={cn(fieldClasses, 'appearance-none')}
            >
              {options.length === 0 && <option value="">Нет подходящих категорий</option>}
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        {hasTx ? (
          <Button
            variant="danger"
            className="flex-1"
            loading={pending}
            disabled={!reassignTo}
            onClick={() =>
              run(
                () => deleteCategoryAction({ id: target.id, reassignTo }),
                'Операции перенесены, категория удалена',
              )
            }
          >
            Перенести и удалить
          </Button>
        ) : (
          <Button
            variant="danger"
            className="flex-1"
            loading={pending}
            onClick={() => run(() => deleteCategoryAction({ id: target.id }), 'Категория удалена')}
          >
            Удалить
          </Button>
        )}
        {hasTx && (
          <Button
            variant="primary"
            className="flex-1"
            disabled={pending}
            onClick={() =>
              run(() => archiveCategoryAction({ id: target.id }), 'Категория в архиве')
            }
          >
            Архивировать
          </Button>
        )}
        <Button variant="ghost" className="flex-1" onClick={onClose}>
          Отмена
        </Button>
      </div>
    </div>
  );
}

export function plural(n: number, forms: [string, string, string]): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}
