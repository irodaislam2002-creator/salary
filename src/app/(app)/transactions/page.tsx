import { PageHeader } from '@/components/layout/page-header';
import { TransactionList } from '@/components/transactions/transaction-list';
import { TransactionsFilters } from '@/components/transactions/transactions-filters';
import { todayISO } from '@/lib/dates';
import { requireUser } from '@/lib/session';
import { parseListFilters } from '@/lib/validators/transaction';
import { db } from '@/server/db';
import { listTransactions, totalsForFilters } from '@/server/services/transactions';

export const metadata = { title: 'Транзакции' };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const filters = parseListFilters(await searchParams);
  const [page, totals] = await Promise.all([
    listTransactions(db, user.id, filters),
    totalsForFilters(db, user.id, filters),
  ]);

  return (
    <>
      <PageHeader title="Транзакции" description="Все доходы и расходы в одном списке" />
      <TransactionsFilters filters={filters} />
      <TransactionList
        // при смене фильтров или данных (после правки/удаления) состояние подгрузки сбрасывается
        key={`${JSON.stringify(filters)}|${page.rows.map((r) => `${r.id}:${r.amountMinor}:${r.categoryId}:${r.occurredOn}`).join(',')}`}
        filters={filters}
        initial={page}
        totals={totals}
        today={todayISO()}
      />
    </>
  );
}
