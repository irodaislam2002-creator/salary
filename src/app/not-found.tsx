import Link from 'next/link';
import { ErrorScreen } from '@/components/layout/error-screen';
import { buttonVariants } from '@/components/ui/button';

export const metadata = { title: 'Страница не найдена' };

export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      title="Страница не найдена"
      description="Такой страницы нет или она была перемещена."
      actions={
        <Link href="/dashboard" className={buttonVariants({ variant: 'primary' })}>
          На главную
        </Link>
      }
    />
  );
}
