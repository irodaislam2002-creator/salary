import { Settings } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export const metadata = { title: 'Настройки' };

export default function Page() {
  return (
    <>
      <PageHeader title="Настройки" />
      <Card>
        <EmptyState
          icon={<Settings />}
          title="Раздел в разработке"
          description="Профиль, валюта и способы входа появятся на Этапе 7."
        />
      </Card>
    </>
  );
}
