'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { profileSchema } from '@/lib/validators/settings';
import { updateProfileAction } from '@/server/actions/settings';

export function ProfileForm({
  name: initialName,
  email,
  image,
}: {
  name: string;
  email: string;
  image: string | null;
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const dirty = name.trim() !== initialName;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ name });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(undefined);
    startTransition(async () => {
      const res = await updateProfileAction(parsed.data);
      if (res.ok) toast.success('Профиль обновлён');
      else setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div className="flex items-center gap-4">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- внешний аватар Google, оптимизация не нужна
          <img
            src={image}
            alt=""
            referrerPolicy="no-referrer"
            className="size-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="neu-inset text-accent flex size-16 shrink-0 items-center justify-center rounded-full text-2xl font-bold"
          >
            {(initialName[0] ?? '?').toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold">{initialName}</p>
          <p className="text-muted truncate text-sm">{email}</p>
        </div>
      </div>
      <Field label="Имя" htmlFor="profile-name" error={error}>
        <Input
          id="profile-name"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!error}
        />
      </Field>
      <div>
        <Button type="submit" variant="primary" loading={pending} disabled={!dirty}>
          Сохранить
        </Button>
      </div>
    </form>
  );
}
