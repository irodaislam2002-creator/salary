import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from './auth';

/** Текущая сессия или null. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/**
 * Единственная точка получения userId на сервере.
 * Для не авторизованных — редирект на /login.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect('/login');
  return session.user;
}
