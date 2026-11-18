'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { deleteAccountAction } from '@/server/actions/settings';

export function DeleteAccount({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="text-muted">
        Аккаунт, все категории и операции будут удалены без возможности восстановления.
      </p>
      <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden /> Удалить аккаунт
      </Button>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title="Удалить аккаунт?"
        description="Это действие необратимо."
      >
        {open && <Form email={email} hasPassword={hasPassword} onClose={() => setOpen(false)} />}
      </ResponsiveDialog>
    </>
  );
}

function Form({
  email,
  hasPassword,
  onClose,
}: {
  email: string;
  hasPassword: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [confirmEmail, setConfirmEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await deleteAccountAction({ confirmEmail, password: password || undefined });
      if (!res.ok) return setErrors(res.fieldErrors ?? { _: res.error });
      toast.success('Аккаунт удалён');
      router.replace('/login');
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field
        label={`Введите ваш email (${email}) для подтверждения`}
        htmlFor="del-email"
        error={errors.confirmEmail}
      >
        <Input
          id="del-email"
          type="email"
          autoComplete="off"
          value={confirmEmail}
          onChange={(e) => setConfirmEmail(e.target.value)}
          aria-invalid={!!errors.confirmEmail}
        />
      </Field>
      {hasPassword && (
        <Field label="Пароль" htmlFor="del-password" error={errors.password}>
          <Input
            id="del-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
          />
        </Field>
      )}
      {errors._ && (
        <p role="alert" className="text-danger text-sm">
          {errors._}
        </p>
      )}
      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1" onClick={onClose}>
          Отмена
        </Button>
        <Button type="submit" variant="danger" className="flex-1" loading={pending}>
          Удалить навсегда
        </Button>
      </div>
    </form>
  );
}
