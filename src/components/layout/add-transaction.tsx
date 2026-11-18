'use client';

import { Plus } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  TransactionForm,
  type EditableTransaction,
} from '@/components/transactions/transaction-form';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { cn } from '@/lib/utils';
import type { Currency } from '@/server/db/schema';
import type { FormCategory } from '@/server/queries/categories';

type Ctx = {
  /** Открыть форму новой операции */
  open: () => void;
  /** Открыть форму редактирования */
  edit: (tx: EditableTransaction) => void;
  currency: Currency;
  categories: FormCategory[];
};
const AddTransactionContext = createContext<Ctx | null>(null);

export function useAddTransaction() {
  const ctx = useContext(AddTransactionContext);
  if (!ctx)
    throw new Error('useAddTransaction должен использоваться внутри AddTransactionProvider');
  return ctx;
}

function isTypingTarget(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

/**
 * Хранит состояние модалки «Операция» (создание и редактирование) и данные для формы.
 * Горячая клавиша «N» открывает форму добавления из любого экрана.
 */
export function AddTransactionProvider({
  currency,
  categories,
  children,
}: {
  currency: Currency;
  categories: FormCategory[];
  children: React.ReactNode;
}) {
  const [state, setState] = useState<{ open: boolean; tx: EditableTransaction | null; n: number }>({
    open: false,
    tx: null,
    n: 0,
  });

  const open = useCallback(() => setState((s) => ({ open: true, tx: null, n: s.n + 1 })), []);
  const edit = useCallback(
    (tx: EditableTransaction) => setState((s) => ({ open: true, tx, n: s.n + 1 })),
    [],
  );
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target) || document.querySelector('[role=dialog]')) return;
      e.preventDefault();
      open();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const value = useMemo(
    () => ({ open, edit, currency, categories }),
    [open, edit, currency, categories],
  );

  return (
    <AddTransactionContext.Provider value={value}>
      {children}
      <ResponsiveDialog
        open={state.open}
        onOpenChange={(o) => !o && close()}
        title={state.tx ? 'Редактировать операцию' : 'Новая операция'}
        description="Сумма, категория и дата"
      >
        {state.open && (
          <TransactionForm
            key={state.n}
            currency={currency}
            categories={categories}
            transaction={state.tx}
            onDone={close}
          />
        )}
      </ResponsiveDialog>
    </AddTransactionContext.Provider>
  );
}

/** FAB «+»: на мобильных — в центре таб-бара, на десктопе — справа внизу. */
export function Fab({ className }: { className?: string }) {
  const { open } = useAddTransaction();
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Добавить транзакцию"
      aria-keyshortcuts="N"
      className={cn(
        'neu-press bg-accent text-on-accent flex size-14 items-center justify-center rounded-full shadow-[8px_8px_18px_var(--shadow-dark),-8px_-8px_18px_var(--shadow-light)] transition-[filter] hover:brightness-110',
        className,
      )}
    >
      <Plus className="size-7" aria-hidden />
    </button>
  );
}
