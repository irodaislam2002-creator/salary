'use client';

import { CircleCheck, CircleMinus } from 'lucide-react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { GoogleIcon } from '@/components/auth/google-icon';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { changePasswordSchema, setPasswordSchema } from '@/lib/validators/settings';
import { changePasswordAction, setPasswordAction } from '@/server/actions/settings';

function Status({ ok, label }: { ok: boolean; label: string }) {
  const Icon = ok ? CircleCheck : CircleMinus;
  return (
    <span
      className={
        ok
          ? 'text-income inline-flex items-center gap-1'
          : 'text-muted inline-flex items-center gap-1'
      }
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </span>
  );
}

export function SignInMethods({
  hasPassword,
  hasGoogle,
  googleAvailable,
}: {
  hasPassword: boolean;
  hasGoogle: boolean;
  googleAvailable: boolean;
}) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = hasPassword
      ? changePasswordSchema.safeParse({ currentPassword: current, newPassword: next })
      : setPasswordSchema.safeParse({ newPassword: next });
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      return setErrors(fe);
    }
    setErrors({});
    startTransition(async () => {
      const res = hasPassword
        ? await changePasswordAction(parsed.data)
        : await setPasswordAction(parsed.data);
      if (!res.ok) return setErrors(res.fieldErrors ?? { _: res.error });
      toast.success(hasPassword ? 'Пароль изменён' : 'Пароль задан');
      setCurrent('');
      setNext('');
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-3">
        <li className="flex items-center justify-between gap-3">
          <span className="font-medium">Email и пароль</span>
          <Status ok={hasPassword} label={hasPassword ? 'Задан' : 'Не задан'} />
        </li>
        <li className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-medium">
            <GoogleIcon className="size-5" /> Google
          </span>
          <Status ok={hasGoogle} label={hasGoogle ? 'Подключён' : 'Не подключён'} />
        </li>
      </ul>
      {!hasGoogle && googleAvailable && (
        <p className="text-muted text-sm">
          Чтобы подключить Google, выйдите и войдите через Google с тем же email — аккаунты
          объединятся автоматически.
        </p>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <h3 className="font-semibold">{hasPassword ? 'Сменить пароль' : 'Задать пароль'}</h3>
        {!hasPassword && (
          <p className="text-muted text-sm">
            Вы входите через Google. Задайте пароль, чтобы можно было входить ещё и по email.
          </p>
        )}
        {hasPassword && (
          <Field label="Текущий пароль" htmlFor="pw-current" error={errors.currentPassword}>
            <Input
              id="pw-current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              aria-invalid={!!errors.currentPassword}
            />
          </Field>
        )}
        <Field
          label="Новый пароль"
          htmlFor="pw-new"
          hint="Минимум 8 символов"
          error={errors.newPassword}
        >
          <Input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            aria-invalid={!!errors.newPassword}
          />
        </Field>
        {errors._ && (
          <p role="alert" className="text-danger text-sm">
            {errors._}
          </p>
        )}
        <div>
          <Button type="submit" variant="primary" loading={pending}>
            {hasPassword ? 'Сменить пароль' : 'Задать пароль'}
          </Button>
        </div>
      </form>
    </div>
  );
}
