'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ErrorScreen } from '@/components/layout/error-screen';
import { Button, buttonVariants } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Подробности только в консоли/логах; пользователю показываем нейтральное сообщение
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      code="500"
      title="Что-то пошло не так"
      description="Произошла непредвиденная ошибка. Попробуйте обновить страницу — ваши данные не пострадали."
      actions={
        <>
          <Button variant="primary" onClick={reset}>
            Повторить
          </Button>
          <Link href="/dashboard" className={buttonVariants({ variant: 'secondary' })}>
            На главную
          </Link>
        </>
      }
    />
  );
}
