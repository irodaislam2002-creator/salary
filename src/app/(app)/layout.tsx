import { AppShell } from '@/components/layout/app-shell';
import { requireUser } from '@/lib/session';
import { listAllCategories } from '@/server/queries/categories';
import { getUserSettings } from '@/server/queries/settings';

// Повторная (полная) проверка сессии для всей группы (app)
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [settings, categories] = await Promise.all([
    getUserSettings(user.id),
    listAllCategories(user.id),
  ]);
  return (
    <AppShell
      user={{ name: user.name, email: user.email }}
      currency={settings.currency}
      categories={categories}
    >
      {children}
    </AppShell>
  );
}
