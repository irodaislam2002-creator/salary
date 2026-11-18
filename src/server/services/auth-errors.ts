import { APIError } from 'better-auth/api';

const MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: 'Неверный пароль',
  PASSWORD_TOO_SHORT: 'Пароль слишком короткий (минимум 8 символов)',
  PASSWORD_TOO_LONG: 'Пароль слишком длинный',
  CREDENTIAL_ACCOUNT_NOT_FOUND: 'Для этого аккаунта пароль не задан',
  SESSION_NOT_FRESH: 'Сессия устарела: выйдите и войдите снова, затем повторите действие',
  PASSWORD_ALREADY_SET: 'Пароль уже задан — используйте смену пароля',
};

/** Человекочитаемое сообщение по ошибке Better Auth (без утечки внутренних деталей). */
export function authErrorMessage(e: unknown): string {
  if (e instanceof APIError) {
    const code = (e.body as { code?: string } | undefined)?.code;
    if (code && MESSAGES[code]) return MESSAGES[code];
    if (e.status === 429 || String(e.statusCode) === '429')
      return 'Слишком много попыток, подождите минуту';
  }
  return 'Не удалось выполнить действие. Попробуйте ещё раз';
}
