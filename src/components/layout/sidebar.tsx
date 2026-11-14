'use client';

import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Brand } from './brand';
import { isActive, NAV_ITEMS } from './nav-items';
import { ThemeToggle } from './theme-toggle';

const STORAGE_KEY = 'salary:sidebar-collapsed';

function readCollapsed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

const noopSubscribe = () => () => {};

/** Боковая панель (стекло), видна с lg. Сворачивается до иконок. */
export function Sidebar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const collapsed = override ?? (isClient ? readCollapsed() : false);

  function toggle() {
    const next = !collapsed;
    setOverride(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* хранилище может быть недоступно — состояние живёт только в сессии */
    }
  }

  async function signOut() {
    await authClient.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <aside
      aria-label="Основная навигация"
      className={cn(
        'glass rounded-sheet sticky top-4 hidden h-[calc(100dvh-2rem)] shrink-0 flex-col gap-6 p-4 transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[72px] items-center' : 'w-[264px]',
      )}
    >
      <div
        className={cn('flex items-center', collapsed ? 'justify-center' : 'justify-between px-2')}
      >
        <Brand hideText={collapsed} />
      </div>

      <nav className="flex flex-1 flex-col gap-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? label : undefined}
              className={cn(
                'rounded-field flex h-12 items-center gap-3 px-3 font-medium transition-colors [&_svg]:size-5 [&_svg]:shrink-0',
                collapsed && 'size-12 justify-center px-0',
                active
                  ? 'neu-inset border-line text-accent border'
                  : 'text-muted hover:bg-accent-soft hover:text-text',
              )}
            >
              <Icon aria-hidden />
              <span className={cn(collapsed && 'sr-only')}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className={cn('flex flex-col gap-3', collapsed && 'items-center')}>
        {!collapsed && (
          <div className="px-2">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="text-muted truncate text-sm">{user.email}</p>
          </div>
        )}
        <div className={cn('flex gap-2', collapsed && 'flex-col')}>
          <ThemeToggle />
          <Button
            variant="secondary"
            size="icon"
            onClick={signOut}
            aria-label="Выйти"
            title="Выйти"
          >
            <LogOut />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggle}
          aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          {!collapsed && 'Свернуть'}
        </Button>
      </div>
    </aside>
  );
}
