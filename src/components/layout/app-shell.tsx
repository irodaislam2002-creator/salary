import type { Currency } from '@/server/db/schema';
import type { FormCategory } from '@/server/queries/categories';
import { AddTransactionProvider, Fab } from './add-transaction';
import { Brand } from './brand';
import { Sidebar } from './sidebar';
import { TabBar } from './tab-bar';
import { ThemeToggle } from './theme-toggle';

/** Каркас приложения: сайдбар (≥ lg), таб-бар (< lg), FAB. */
export function AppShell({
  user,
  currency,
  categories,
  children,
}: {
  user: { name: string; email: string };
  currency: Currency;
  categories: FormCategory[];
  children: React.ReactNode;
}) {
  return (
    <AddTransactionProvider currency={currency} categories={categories}>
      <div className="mx-auto flex w-full max-w-[1480px] flex-1 gap-6 p-0 lg:p-4">
        <Sidebar user={user} />
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Мобильная шапка */}
          <header className="flex items-center justify-between px-4 pt-4 lg:hidden">
            <Brand />
            <ThemeToggle />
          </header>
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-6 pb-32 lg:px-4 lg:pt-4 lg:pb-8">
            {children}
          </main>
        </div>
      </div>
      <TabBar />
      {/* FAB на десктопе */}
      <Fab className="fixed right-8 bottom-8 z-40 hidden lg:flex" />
    </AddTransactionProvider>
  );
}
