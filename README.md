# Salary — учёт доходов и расходов

Next.js 16 (App Router) · Turso (libSQL) + Drizzle · Better Auth (email + Google) · Tailwind CSS 4 · Recharts.
Валюта на аккаунт: сум (UZS) или доллар (USD). Светлая и тёмная темы, адаптив от 360 px.

Документация проекта: [`PRD-SPEC.md`](./PRD-SPEC.md) · [`design.md`](./design.md) · [`PLAN.md`](./PLAN.md) · [`task.md`](./task.md).

## Скриншоты

| Дашборд                                                  | Транзакции (мобильный, тёмная)                               |
| -------------------------------------------------------- | ------------------------------------------------------------ |
| ![Дашборд](docs/screenshots/dashboard-light-desktop.png) | ![Транзакции](docs/screenshots/transactions-dark-mobile.png) |

Остальные — в [`docs/screenshots`](./docs/screenshots) (4 экрана × 2 темы × десктоп/мобильный).

## Запуск

```bash
npm install
cp .env.example .env.local   # заполнить значения
npm run db:migrate           # применить миграции (без Turso — локальный файл local.db)
npm run dev                  # http://localhost:3000
npm run db:seed              # (опционально) демо-пользователь demo@salary.app / demo-password-123
```

Без `TURSO_DATABASE_URL` приложение использует локальный SQLite-файл `local.db`.
Вход через Google включается автоматически, когда заданы `GOOGLE_CLIENT_ID` и `GOOGLE_CLIENT_SECRET`
(redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`).

## Скрипты

| Команда                | Назначение                                                  |
| ---------------------- | ----------------------------------------------------------- |
| `npm run dev`          | dev-сервер                                                  |
| `npm run build`        | production-сборка                                           |
| `npm run lint`         | ESLint                                                      |
| `npm run typecheck`    | проверка типов (`tsc --noEmit`)                             |
| `npm run format`       | форматирование Prettier                                     |
| `npm run format:check` | проверка форматирования (для CI)                            |
| `npm test`             | unit и интеграционные тесты (Vitest, временная libSQL-база) |
| `npm run test:e2e`     | E2E и a11y (Playwright + axe), профили desktop и mobile     |
| `npm run db:generate`  | сгенерировать миграцию из `schema.ts`                       |
| `npm run db:migrate`   | применить миграции                                          |
| `npm run db:studio`    | Drizzle Studio                                              |
| `npm run db:seed`      | демо-данные                                                 |

## Переменные окружения

См. `.env.example`. Секреты хранятся только в `.env.local` (не коммитится).

| Переменная                                 | Описание                                                |
| ------------------------------------------ | ------------------------------------------------------- |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`   | подключение к Turso (иначе локальный `file:./local.db`) |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`    | секрет (≥ 32 символов) и базовый URL авторизации        |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth (необязательно)                            |
| `DISABLE_RATE_LIMIT=1`                     | только для тестов; в production игнорируется            |

## Структура

```
src/app            маршруты (App Router): (auth), (app), api/auth
src/components     UI: ui, layout, categories, transactions, dashboard, settings
src/server         db (схема, миграции), services (бизнес-логика), queries, actions (Server Actions)
src/lib            деньги, даты, периоды, валидаторы (zod), auth
tests              unit и интеграционные (Vitest)
e2e                Playwright: основной сценарий и a11y
scripts            seed-demo.ts
```

Принципы: деньги хранятся целыми «minor»-единицами (×100); `userId` берётся только из сессии
(`requireUser()`); бизнес-логика в `services` принимает `db` явно, поэтому тестируется на временной базе;
компоненты не обращаются к БД (правило ESLint).

## Безопасность

- Каждый Server Action начинается с `requireUser()` — это проверяется тестом `tests/unit/actions-security.test.ts`.
- Заголовки: CSP, HSTS (в production), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Rate-limit на вход и регистрацию (5 запросов в минуту), хранится в БД.
- Удаление аккаунта: подтверждение email + пароль; данные пользователя удаляются в одной транзакции.

## Выпуск (Vercel + Turso)

1. Создать базы: `turso db create salary-prod` → `turso db show salary-prod --url`, `turso db tokens create salary-prod`.
2. Применить миграции к prod: `TURSO_DATABASE_URL=… TURSO_AUTH_TOKEN=… npm run db:migrate`.
3. В Vercel добавить переменные окружения из таблицы выше (`BETTER_AUTH_URL` = боевой домен).
4. В Google Cloud Console добавить redirect URI `https://<домен>/api/auth/callback/google` и опубликовать экран согласия.
5. Бэкапы Turso: включить point-in-time recovery в настройках базы и периодически делать `turso db shell salary-prod .dump > backup.sql`.
6. Мониторинг ошибок (например, Sentry) подключается в `src/app/error.tsx` и `global-error.tsx`.

> Версия Next.js новая: перед написанием кода сверяйтесь с `node_modules/next/dist/docs/` (см. `AGENTS.md`).
