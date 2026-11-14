'use client';

import { Plus } from 'lucide-react';
import { createContext, useContext, useState } from 'react';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { cn } from '@/lib/utils';

type Ctx = { open: () => void };
const AddTransactionContext = createContext<Ctx | null>(null);

export function useAddTransaction() {
  const ctx = useContext(AddTransactionContext);
  if (!ctx)
    throw new Error('useAddTransaction должен использоваться внутри AddTransactionProvider');
  return ctx;
}

/**
 * Хранит состояние модалки «Новая транзакция». Содержимое формы появится на Этапе 5.
 */
export function AddTransactionProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <AddTransactionContext.Provider value={{ open: () => setOpen(true) }}>
      {children}
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Новая транзакция"
        description="Форма добавления появится на Этапе 5."
      >
        <p className="text-muted">Здесь будут: тип, сумма, категория, дата и заметка.</p>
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
      className={cn(
        'neu-press bg-accent text-on-accent flex size-14 items-center justify-center rounded-full shadow-[8px_8px_18px_var(--shadow-dark),-8px_-8px_18px_var(--shadow-light)] transition-[filter] hover:brightness-110',
        className,
      )}
    >
      <Plus className="size-7" aria-hidden />
    </button>
  );
}
