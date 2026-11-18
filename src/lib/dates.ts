/** Часовой пояс приложения для «сегодня» на сервере. */
export const APP_TZ = 'Asia/Tashkent';

/** Сегодняшняя дата 'YYYY-MM-DD' в часовом поясе приложения. */
export function todayISO(now: Date = new Date(), tz: string = APP_TZ): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidISODate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function isValidMonth(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

/** 'YYYY-MM' из даты. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Границы месяца включительно: '2026-02' → { from: '2026-02-01', to: '2026-02-28' }. */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}

/** Сдвиг месяца: addMonths('2026-01', -1) → '2025-12'. */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Последовательность из n месяцев, заканчивающаяся `endMonth` (по возрастанию). */
export function lastMonths(endMonth: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addMonths(endMonth, i - (n - 1)));
}

export function addDays(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

const MONTHS_RU = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];
const MONTHS_RU_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

/** «Ноябрь 2026» */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const name = MONTHS_RU[m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${y}`;
}

/** Короткая подпись месяца для оси: «ноя». */
export function monthShort(month: string): string {
  const m = Number(month.split('-')[1]);
  return MONTHS_RU[m - 1].slice(0, 3);
}

/** «Сегодня, 14 ноября» / «Вчера, …» / «14 ноября» / «14 ноября 2025». */
export function dayLabel(date: string, today: string = todayISO()): string {
  const [y, m, d] = date.split('-').map(Number);
  const base = `${d} ${MONTHS_RU_GEN[m - 1]}`;
  if (date === today) return `Сегодня, ${base}`;
  if (date === addDays(today, -1)) return `Вчера, ${base}`;
  return y === Number(today.slice(0, 4)) ? base : `${base} ${y}`;
}
