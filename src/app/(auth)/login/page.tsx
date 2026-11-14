import Link from 'next/link';
import { GoogleButton } from '@/components/auth/google-button';
import { LoginForm } from '@/components/auth/login-form';
import { safeRedirectPath } from '@/lib/safe-redirect';

export const metadata = { title: 'Вход — Salary' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeRedirectPath(next);
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <>
      <h1 className="text-2xl font-bold">Вход</h1>
      {error === 'oauth' && (
        <p role="alert" className="text-sm text-red-600">
          Не удалось войти через Google. Попробуйте ещё раз.
        </p>
      )}
      {googleEnabled && (
        <>
          <GoogleButton next={target} />
          <p className="text-center text-sm opacity-60">или</p>
        </>
      )}
      <LoginForm next={target} />
      <p className="text-center text-sm">
        Нет аккаунта?{' '}
        <Link href="/register" className="font-medium underline">
          Зарегистрироваться
        </Link>
      </p>
    </>
  );
}
