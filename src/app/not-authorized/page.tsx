import Link from 'next/link';
import { ErrorScreen } from '@/components/layout/error-screen';
import { buttonVariants } from '@/components/ui/button';

export const metadata = { title: 'Нет доступа' };

export default function NotAuthorized() {
  return (
    <ErrorScreen
      code="403"
      title="Нет доступа"
      description="У вас нет прав для просмотра этой страницы. Войдите в нужный аккаунт."
      actions={
        <>
          <Link href="/login" className={buttonVariants({ variant: 'primary' })}>
            Войти
          </Link>
          <Link href="/dashboard" className={buttonVariants({ variant: 'secondary' })}>
            На главную
          </Link>
        </>
      }
    />
  );
}
