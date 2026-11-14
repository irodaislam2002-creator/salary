import { LayoutDashboard } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export const metadata = { title: 'Дашборд' };

export default function Page() {
  return (
    <>
      <PageHeader title="Дашборд" />
      <Card>
        <EmptyState
          icon={<LayoutDashboard />}
          title="Раздел в разработке"
          description="Итоги, расходы по категориям и динамика появятся на Этапе 6."
        />
      </Card>
    </>
  );
}
