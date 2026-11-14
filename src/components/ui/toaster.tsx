'use client';

import { useTheme } from 'next-themes';
import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="bottom-center"
      offset={{ bottom: 96 }}
      mobileOffset={{ bottom: 96 }}
      toastOptions={{
        classNames: {
          toast: 'glass! rounded-field! text-text! font-body!',
          description: 'text-muted!',
          actionButton: 'bg-accent! text-on-accent!',
        },
      }}
    />
  );
}
