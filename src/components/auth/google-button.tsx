'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { GoogleIcon } from './google-icon';

export function GoogleButton({ next }: { next: string }) {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    await authClient.signIn.social({
      provider: 'google',
      callbackURL: next,
      errorCallbackURL: '/login?error=oauth',
    });
    // Успешный вызов делает редирект; сюда попадаем только при ошибке
    setLoading(false);
  }

  return (
    <Button variant="secondary" size="lg" className="w-full" onClick={onClick} loading={loading}>
      {!loading && <GoogleIcon className="size-5" />}
      {loading ? 'Переход в Google…' : 'Продолжить с Google'}
    </Button>
  );
}
