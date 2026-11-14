import { SignOutButton } from '@/components/auth/sign-out-button';
import { requireUser } from '@/lib/session';

export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <main className="flex flex-1 flex-col items-start gap-4 p-8">
      <h1 className="text-2xl font-bold">Дашборд</h1>
      <p>
        Вы вошли как {user.name} ({user.email})
      </p>
      <SignOutButton />
    </main>
  );
}
