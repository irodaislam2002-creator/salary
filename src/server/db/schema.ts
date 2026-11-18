import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { user } from './auth-schema';

export * from './auth-schema';

export const CURRENCIES = ['UZS', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const TRANSACTION_TYPES = ['income', 'expense'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

const newId = () => crypto.randomUUID();
const nowMs = () => Date.now();

export const userSettings = sqliteTable(
  'user_settings',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    currency: text('currency', { enum: CURRENCIES }).notNull().default('UZS'),
    locale: text('locale').notNull().default('ru-RU'),
    weekStartsOn: integer('week_starts_on').notNull().default(1),
    createdAt: integer('created_at').notNull().$defaultFn(nowMs),
  },
  (t) => [check('user_settings_currency_chk', sql`${t.currency} IN ('UZS','USD')`)],
);

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey().$defaultFn(newId),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type', { enum: TRANSACTION_TYPES }).notNull(),
    name: text('name').notNull(),
    // categoryNameKey(name): ключ уникальности без учёта регистра (в т.ч. кириллицы)
    nameKey: text('name_key').notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: integer('created_at').notNull().$defaultFn(nowMs),
  },
  (t) => [
    check('categories_type_chk', sql`${t.type} IN ('income','expense')`),
    uniqueIndex('categories_user_type_name_uq').on(t.userId, t.type, t.nameKey),
    index('categories_user_type_archived_idx').on(t.userId, t.type, t.isArchived),
  ],
);

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey().$defaultFn(newId),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    // Денормализовано (= categories.type) для быстрых агрегаций
    type: text('type', { enum: TRANSACTION_TYPES }).notNull(),
    // Минорные единицы, всегда ×100 (см. PRD-SPEC §9)
    amountMinor: integer('amount_minor').notNull(),
    // Локальная дата пользователя: 'YYYY-MM-DD'
    occurredOn: text('occurred_on').notNull(),
    note: text('note'),
    // Нормализованная заметка (lowercase 'ru') для поиска без учёта регистра
    noteKey: text('note_key'),
    createdAt: integer('created_at').notNull().$defaultFn(nowMs),
    updatedAt: integer('updated_at').notNull().$defaultFn(nowMs).$onUpdate(nowMs),
  },
  (t) => [
    check('transactions_type_chk', sql`${t.type} IN ('income','expense')`),
    check('transactions_amount_chk', sql`${t.amountMinor} > 0`),
    index('transactions_user_date_idx').on(t.userId, t.occurredOn, t.id),
    index('transactions_user_type_date_idx').on(t.userId, t.type, t.occurredOn),
    index('transactions_user_category_date_idx').on(t.userId, t.categoryId, t.occurredOn),
  ],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type UserSettings = typeof userSettings.$inferSelect;
