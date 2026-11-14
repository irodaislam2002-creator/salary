'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Fab } from './add-transaction';
import { isActive, NAV_ITEMS } from './nav-items';

/** Нижний таб-бар (стекло) для экранов < lg. FAB «+» — по центру. */
export function TabBar() {
  const pathname = usePathname();
  const left = NAV_ITEMS.slice(0, 2);
  const right = NAV_ITEMS.slice(2);

  const renderItem = ({ href, label, icon: Icon }: (typeof NAV_ITEMS)[number]) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'rounded-field flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-0 py-1 text-[11px] font-medium [&_svg]:size-6',
          active ? 'text-accent' : 'text-muted',
        )}
      >
        <Icon aria-hidden />
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Основная навигация"
      className="glass rounded-sheet fixed inset-x-3 bottom-3 z-40 flex items-center px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {left.map(renderItem)}
      <div className="flex w-16 shrink-0 justify-center">
        <Fab className="-mt-8" />
      </div>
      {right.map(renderItem)}
    </nav>
  );
}
