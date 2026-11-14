'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { registerSchema } from '@/lib/validators/auth';

type FieldErrors = Partial<Record<'name' | 'email' | 'password', string>>;

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({ name: f.name?.[0], email: f.email?.[0], password: f.password?.[0] });
      return;
    }
    setErrors({});
    setPending(true);
    const { error } = await authClient.signUp.email(parsed.data);
    setPending(false);
    if (error) {
      if (error.status === 429) setFormError('Слишком много попыток. Попробуйте через минуту.');
      else if (error.code === 'USER_ALREADY_EXISTS' || error.status === 422)
        setErrors({ email: 'Пользователь с таким email уже существует' });
      else setFormError('Не удалось зарегистрироваться. Попробуйте ещё раз.');
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <label className="flex flex-col gap-1">
        <span>Имя</span>
        <input name="name" autoComplete="name" className="rounded-2xl border px-4 py-3" />
        {errors.name && (
          <span role="alert" className="text-sm text-red-600">
            {errors.name}
          </span>
        )}
      </label>
      <label className="flex flex-col gap-1">
        <span>Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          className="rounded-2xl border px-4 py-3"
        />
        {errors.email && (
          <span role="alert" className="text-sm text-red-600">
            {errors.email}
          </span>
        )}
      </label>
      <label className="flex flex-col gap-1">
        <span>Пароль</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          className="rounded-2xl border px-4 py-3"
        />
        {errors.password && (
          <span role="alert" className="text-sm text-red-600">
            {errors.password}
          </span>
        )}
      </label>
      {formError && (
        <p role="alert" className="text-sm text-red-600">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-2xl bg-emerald-700 px-4 py-3 font-medium text-white disabled:opacity-60"
      >
        {pending ? 'Создание…' : 'Создать аккаунт'}
      </button>
    </form>
  );
}
