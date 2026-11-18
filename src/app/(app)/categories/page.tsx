import { CategoriesView } from '@/components/categories/categories-view';
import { PageHeader } from '@/components/layout/page-header';
import { monthOf, monthRange, todayISO } from '@/lib/dates';
import { requireUser } from '@/lib/session';
import { db } from '@/server/db';
import { getUserSettings } from '@/server/queries/settings';
import { listCategories } from '@/server/services/categories';

export const metadata = { title: 'Категории' };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab } = await searchParams;
  const range = monthRange(monthOf(todayISO()));
  const [settings, expense, income] = await Promise.all([
    getUserSettings(user.id),
    listCategories(db, user.id, 'expense', range),
    listCategories(db, user.id, 'income', range),
  ]);

  return (
    <>
      <PageHeader title="Категории" description="Сгруппируйте доходы и расходы по своим правилам" />
      <CategoriesView
        initialTab={tab === 'income' ? 'income' : 'expense'}
        currency={settings.currency}
        data={{ expense, income }}
      />
    </>
  );
}
