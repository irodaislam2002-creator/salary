import { ArrowLeftRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export const metadata = { title: 'Транзакции' };

export default function Page() {
  return (
    <>
      <PageHeader title="Транзакции" />
      <Card>
        <EmptyState
          icon={<ArrowLeftRight />}
          title="Раздел в разработке"
          description="Список и фильтры транзакций появятся на Этапе 5."
        />
      </Card>
    </>
  );
}
