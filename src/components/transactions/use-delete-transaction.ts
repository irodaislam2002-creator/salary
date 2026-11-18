'use client';

import { toast } from 'sonner';
import { deleteTransactionAction, restoreTransactionAction } from '@/server/actions/transactions';

/**
 * Удаление операции с Undo-тостом: сразу удаляем на сервере, а «Отменить»
 * возвращает операцию с тем же id по снимку.
 */
export async function deleteWithUndo(id: string, onDone?: () => void): Promise<boolean> {
  const res = await deleteTransactionAction({ id });
  if (!res.ok) {
    toast.error(res.error);
    return false;
  }
  const snapshot = res.data;
  onDone?.();
  toast('Операция удалена', {
    duration: 6000,
    action: {
      label: 'Отменить',
      onClick: async () => {
        const r = await restoreTransactionAction(snapshot);
        if (r.ok) toast.success('Операция восстановлена');
        else toast.error(r.error);
      },
    },
  });
  return true;
}
