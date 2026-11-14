'use client';

import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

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
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="w-full rounded-2xl border px-4 py-3 font-medium disabled:opacity-60"
    >
      {loading ? 'Переход в Google…' : 'Продолжить с Google'}
    </button>
  );
}
