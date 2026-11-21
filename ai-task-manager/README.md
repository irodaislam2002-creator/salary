# AI Tasks — матрица Эйзенхауэра с Gemini

Минималистичный тёмный таск-менеджер (Next.js App Router + Turso + Gemini), без авторизации.

## Возможности

- **Brain Dump** — свободный текст или голос (Web Speech API, `ru-RU`). Кнопка «Разобрать с помощью ИИ» отправляет текст на сервер, где Gemini со **строгим JSON (Structured Output / `responseSchema`)** извлекает задачи: название, дедлайн, категорию, срочность/важность и причину приоритета (≤ 7 слов). Результат пишется в Turso.
- **Матрица Эйзенхауэра 2×2** — чекбокс, ИИ-обоснование, дедлайн (редактируется), перенос drag & drop между квадрантами (мышь и тач), удаление, разбивка на подзадачи через Gemini.
- **Прогресс по дням** — процент выполненных задач на сегодня и по каждому дню недели. Задача относится ко дню дедлайна (если его нет — ко дню создания). Клик по дню фильтрует матрицу.

## Запуск

```bash
npm install
cp .env.example .env.local   # заполните ключи
npm run dev
```

| Переменная | Назначение |
| --- | --- |
| `GEMINI_API_KEY` | Ключ Gemini ([AI Studio](https://aistudio.google.com/apikey)). Читается **только на сервере** в route handlers. |
| `GEMINI_MODEL` | Необязательно, по умолчанию `gemini-2.5-flash`. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | База Turso. Если URL не задан — локальный файл `local.db`. |

Turso:

```bash
turso db create tasks
turso db show tasks --url
turso db tokens create tasks
```

Таблицы создаются автоматически при первом запросе.

## Архитектура

```
src/app/api/
  tasks/route.ts                GET    список задач с подзадачами
  tasks/parse/route.ts          POST   Brain Dump: текст → Gemini → БД
  tasks/[id]/route.ts           PATCH  done / quadrant / deadline / title; DELETE
  tasks/[id]/breakdown/route.ts POST   подзадачи через Gemini
  subtasks/[id]/route.ts        PATCH  отметка подзадачи
src/lib/gemini.ts               клиент Gemini (server-only, structured output, retry)
src/lib/ai.ts                   промпты, схемы и валидация ответа модели
src/lib/tasks-repo.ts           работа с Turso
```

Ответ модели не доверяется слепо: категория проверяется по enum, дедлайн — по формату даты, причина приоритета обрезается до 7 слов.
