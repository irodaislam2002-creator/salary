import type { TransactionType } from './schema';

type SeedCategory = { type: TransactionType; name: string; icon: string; color: string };

// icon — ключ Lucide (kebab-case), color — из палитры design.md §8
export const DEFAULT_CATEGORIES: SeedCategory[] = [
  { type: 'expense', name: 'Продукты', icon: 'shopping-basket', color: '#84CC16' },
  { type: 'expense', name: 'Кафе и рестораны', icon: 'utensils', color: '#F97316' },
  { type: 'expense', name: 'Транспорт', icon: 'bus', color: '#3B82F6' },
  { type: 'expense', name: 'Жильё', icon: 'house', color: '#8B5CF6' },
  { type: 'expense', name: 'Коммунальные', icon: 'zap', color: '#EAB308' },
  { type: 'expense', name: 'Здоровье', icon: 'heart-pulse', color: '#EF4444' },
  { type: 'expense', name: 'Одежда', icon: 'shirt', color: '#D946EF' },
  { type: 'expense', name: 'Развлечения', icon: 'popcorn', color: '#EC4899' },
  { type: 'expense', name: 'Подписки', icon: 'repeat', color: '#06B6D4' },
  { type: 'expense', name: 'Образование', icon: 'graduation-cap', color: '#14B8A6' },
  { type: 'expense', name: 'Подарки', icon: 'gift', color: '#F97316' },
  { type: 'expense', name: 'Путешествия', icon: 'plane', color: '#3B82F6' },
  { type: 'expense', name: 'Прочее', icon: 'ellipsis', color: '#64748B' },

  { type: 'income', name: 'Зарплата', icon: 'wallet', color: '#10B981' },
  { type: 'income', name: 'Аванс', icon: 'banknote', color: '#14B8A6' },
  { type: 'income', name: 'Премия', icon: 'award', color: '#EAB308' },
  { type: 'income', name: 'Фриланс', icon: 'laptop', color: '#3B82F6' },
  { type: 'income', name: 'Инвестиции', icon: 'trending-up', color: '#8B5CF6' },
  { type: 'income', name: 'Подарки', icon: 'gift', color: '#EC4899' },
  { type: 'income', name: 'Прочее', icon: 'ellipsis', color: '#64748B' },
];
