import { Tags } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export const metadata = { title: 'Категории' };

export default function Page() {
  return (
    <>
      <PageHeader title="Категории" />
      <Card>
        <EmptyState
          icon={<Tags />}
          title="Раздел в разработке"
          description="Управление категориями появится на Этапе 4."
        />
      </Card>
    </>
  );
}
