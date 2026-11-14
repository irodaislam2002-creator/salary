'use client';

import { useSyncExternalStore } from 'react';

/** Подписка на media query без рассинхрона при гидрации (на сервере — serverDefault). */
export function useMediaQuery(query: string, serverDefault = false) {
  return useSyncExternalStore(
    (notify) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', notify);
      return () => mql.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => serverDefault,
  );
}
