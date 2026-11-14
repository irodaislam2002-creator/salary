/** Допускает только внутренние пути вида "/path", иначе возвращает fallback (защита от open redirect). */
export function safeRedirectPath(next: string | null | undefined, fallback = '/dashboard') {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}
