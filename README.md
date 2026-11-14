# Salary — учёт доходов и расходов

Next.js (App Router) · Turso (libSQL) + Drizzle · Better Auth (email + Google) · Tailwind CSS.

Документация проекта: [`PRD-SPEC.md`](./PRD-SPEC.md) · [`design.md`](./design.md) · [`PLAN.md`](./PLAN.md) · [`task.md`](./task.md).

## Запуск

```bash
npm install
cp .env.example .env.local   # заполнить значения
npm run dev                  # http://localhost:3000
```

## Скрипты

| Команда                | Назначение                       |
| ---------------------- | -------------------------------- |
| `npm run dev`          | dev-сервер                       |
| `npm run build`        | production-сборка                |
| `npm run lint`         | ESLint                           |
| `npm run typecheck`    | проверка типов (`tsc --noEmit`)  |
| `npm run format`       | форматирование Prettier          |
| `npm run format:check` | проверка форматирования (для CI) |

## Переменные окружения

См. `.env.example`. Секреты хранятся только в `.env.local` (не коммитится).

| Переменная                                 | Описание                         |
| ------------------------------------------ | -------------------------------- |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`   | подключение к Turso              |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`    | секрет и базовый URL авторизации |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth                     |

## Структура

```
src/app            маршруты (App Router)
src/components     UI (ui, layout, charts, transactions, categories)
src/server         БД, запросы, server actions
src/lib            утилиты (деньги, даты, валидаторы)
tests              unit и e2e
```

> Версия Next.js новая: перед написанием кода сверяйтесь с `node_modules/next/dist/docs/` (см. `AGENTS.md`).
