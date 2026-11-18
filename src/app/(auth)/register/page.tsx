import Link from 'next/link';
import { GoogleButton } from '@/components/auth/google-button';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata = { title: 'Регистрация — Salary' };

// Читает env на запросе (наличие Google), не должна пререндериться на билде
export const dynamic = 'force-dynamic';

export default function RegisterPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <>
      <h1 className="text-2xl font-bold">Регистрация</h1>
      {googleEnabled && (
        <>
          <GoogleButton next="/dashboard" />
          <p className="text-muted text-center text-sm">или</p>
        </>
      )}
      <RegisterForm next="/dashboard" />
      <p className="text-muted text-center text-sm">
        Уже есть аккаунт?{' '}
        <Link href="/login" className="text-accent-text font-semibold underline underline-offset-4">
          Войти
        </Link>
      </p>
    </>
  );
}
