import { Suspense } from 'react';
import { ExpenseDonut } from '@/components/dashboard/expense-donut';
import { MonthlyBars } from '@/components/dashboard/monthly-bars';
import { PeriodSelector } from '@/components/dashboard/period-selector';
import { StatCard } from '@/components/dashboard/stat-card';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { todayISO } from '@/lib/dates';
import { parsePeriod, periodQuery } from '@/lib/period';
import { requireUser } from '@/lib/session';
import { computeDelta, groupSlices } from '@/lib/summary-utils';
import { db } from '@/server/db';
import { getUserSettings } from '@/server/queries/settings';
import { expensesByCategory, monthlySeries, periodTotals } from '@/server/services/summary';

export const metadata = { title: 'Дашборд' };

type SP = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const today = todayISO();
  const period = parsePeriod(sp, today);
  const range: 6 | 12 = (Array.isArray(sp.range) ? sp.range[0] : sp.range) === '12' ? 12 : 6;
  const { currency } = await getUserSettings(user.id);

  return (
    <>
      <PageHeader title="Дашборд" description="Баланс, расходы по категориям и динамика" />
      <PeriodSelector period={period} today={today} range={range} />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardData userId={user.id} currency={currency} period={period} range={range} />
      </Suspense>
    </>
  );
}

async function DashboardData({
  userId,
  currency,
  period,
  range,
}: {
  userId: string;
  currency: 'UZS' | 'USD';
  period: ReturnType<typeof parsePeriod>;
  range: 6 | 12;
}) {
  const [cur, prev, byCategory, series] = await Promise.all([
    periodTotals(db, userId, period),
    periodTotals(db, userId, period.prev),
    expensesByCategory(db, userId, period),
    monthlySeries(db, userId, period.endMonth, range),
  ]);

  const slices = groupSlices(byCategory);
  const balance = cur.income - cur.expense;
  const prevBalance = prev.income - prev.expense;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          hero
          label="Баланс за период"
          value={balance}
          signed
          currency={currency}
          delta={computeDelta(balance, prevBalance)}
          prevLabel={period.prev.label}
          upIsGood
        />
        <StatCard
          label="Доходы"
          value={cur.income}
          currency={currency}
          tone="income"
          delta={computeDelta(cur.income, prev.income)}
          prevLabel={period.prev.label}
          upIsGood
        />
        <StatCard
          label="Расходы"
          value={cur.expense}
          currency={currency}
          tone="expense"
          delta={computeDelta(cur.expense, prev.expense)}
          prevLabel={period.prev.label}
          upIsGood={false}
        />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <ExpenseDonut
          slices={slices}
          total={cur.expense}
          currency={currency}
          range={{ from: period.from, to: period.to }}
        />
        <MonthlyBars
          data={series}
          currency={currency}
          range={range}
          baseHref={`/dashboard?${periodQuery(period)}`}
        />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Загрузка">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
