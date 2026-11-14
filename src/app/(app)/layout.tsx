import { requireUser } from '@/lib/session';

// Повторная (полная) проверка сессии для всей группы (app)
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <>{children}</>;
}
