/**
 * Демо-данные: пользователь demo@salary.app и ~12 месяцев реалистичных операций.
 * Запуск: npm run db:seed  (использует TURSO_DATABASE_URL из .env.local, иначе локальный файл).
 * Повторный запуск пересоздаёт операции демо-пользователя; чужие данные не затрагиваются.
 */
import { config } from 'dotenv';
import { eq } from 'drizzle-orm';

config({ path: '.env.local' });

const EMAIL = process.env.DEMO_EMAIL ?? 'demo@salary.app';
const PASSWORD = process.env.DEMO_PASSWORD ?? 'demo-password-123';

// Детерминированный генератор, чтобы скриншоты были воспроизводимы
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function main() {
  const { db } = await import('../src/server/db');
  const { auth } = await import('../src/lib/auth');
  const { categories, transactions, user } = await import('../src/server/db/schema');
  const { addMonths, monthOf, todayISO } = await import('../src/lib/dates');

  let [u] = await db.select().from(user).where(eq(user.email, EMAIL));
  if (!u) {
    await auth.api.signUpEmail({ body: { name: 'Демо', email: EMAIL, password: PASSWORD } });
    [u] = await db.select().from(user).where(eq(user.email, EMAIL));
  }
  await db.delete(transactions).where(eq(transactions.userId, u.id));

  const cats = await db.select().from(categories).where(eq(categories.userId, u.id));
  const id = (type: 'income' | 'expense', name: string) => {
    const c = cats.find((x) => x.type === type && x.name === name);
    if (!c) throw new Error(`Нет категории ${name}`);
    return c.id;
  };

  const rand = rng(42);
  const today = todayISO();
  const thisMonth = monthOf(today);
  const rows: (typeof transactions.$inferInsert)[] = [];
  const add = (
    type: 'income' | 'expense',
    cat: string,
    sum: number,
    month: string,
    day: number,
    note?: string,
  ) => {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    if (date > today) return; // в будущее не пишем
    rows.push({
      userId: u.id,
      categoryId: id(type, cat),
      type,
      amountMinor: Math.round(sum) * 100,
      occurredOn: date,
      note: note ?? null,
      noteKey: note ? note.toLocaleLowerCase('ru') : null,
    });
  };
  const jitter = (base: number, pct = 0.2) => base * (1 - pct + rand() * pct * 2);

  for (let i = -11; i <= 0; i++) {
    const m = addMonths(thisMonth, i);
    add('income', 'Зарплата', 9_000_000 + i * 60_000, m, 5, 'Зарплата');
    if (rand() > 0.4) add('income', 'Фриланс', jitter(1_500_000, 0.5), m, 18, 'Проект для клиента');
    if (i % 3 === 0) add('income', 'Премия', 2_000_000, m, 25, 'Квартальная премия');
    add('expense', 'Жильё', 3_000_000, m, 1, 'Аренда');
    add('expense', 'Коммунальные', jitter(450_000, 0.15), m, 8, 'Свет, газ, вода');
    add('expense', 'Подписки', 120_000, m, 3, 'Музыка и видео');
    for (let w = 0; w < 4; w++)
      add('expense', 'Продукты', jitter(650_000), m, 3 + w * 7, 'Супермаркет');
    for (let k = 0; k < 6; k++)
      add('expense', 'Кафе и рестораны', jitter(140_000, 0.4), m, 2 + k * 4, 'Кафе');
    for (let k = 0; k < 8; k++)
      add('expense', 'Транспорт', jitter(35_000, 0.3), m, 1 + k * 3, 'Такси');
    if (rand() > 0.5) add('expense', 'Здоровье', jitter(380_000, 0.5), m, 12, 'Аптека');
    if (rand() > 0.6) add('expense', 'Одежда', jitter(900_000, 0.5), m, 20, 'Одежда');
    if (rand() > 0.5) add('expense', 'Развлечения', jitter(300_000, 0.5), m, 15, 'Кино');
    if (rand() > 0.8) add('expense', 'Путешествия', jitter(3_500_000, 0.3), m, 22, 'Билеты');
    if (rand() > 0.7) add('expense', 'Подарки', jitter(250_000, 0.4), m, 27, 'Подарок');
  }

  for (let i = 0; i < rows.length; i += 400) {
    await db.insert(transactions).values(rows.slice(i, i + 400));
  }
  const [{ n }] = [{ n: rows.length }];
  console.log(`Готово: ${EMAIL} / ${PASSWORD}, операций: ${n}`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
