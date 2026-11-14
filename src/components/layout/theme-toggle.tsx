'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';

const ORDER = ['system', 'light', 'dark'] as const;
const LABEL = { system: 'Системная тема', light: 'Светлая тема', dark: 'Тёмная тема' } as const;

const subscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { theme = 'system', setTheme } = useTheme();
  // Тема известна только на клиенте — до гидрации показываем нейтральную иконку
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const current = (mounted ? theme : 'system') as (typeof ORDER)[number];
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
  const Icon = current === 'light' ? Sun : current === 'dark' ? Moon : Monitor;

  return (
    <Button
      variant="secondary"
      size="icon"
      className={className}
      onClick={() => setTheme(next)}
      aria-label={`${LABEL[current]}. Переключить на: ${LABEL[next].toLowerCase()}`}
      title={LABEL[current]}
    >
      <Icon />
    </Button>
  );
}
