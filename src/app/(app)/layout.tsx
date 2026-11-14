import { AppShell } from '@/components/layout/app-shell';
import { requireUser } from '@/lib/session';

// Повторная (полная) проверка сессии для всей группы (app)
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AppShell user={{ name: user.name, email: user.email }}>{children}</AppShell>;
}
