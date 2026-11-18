import type { Currency } from '@/server/db/schema';

/** Суммы хранятся целыми минорными единицами (×100) для обеих валют. */
export const MINOR = 100;

export const CURRENCY_META: Record<Currency, { decimals: 0 | 2; label: string; symbol: string }> = {
  UZS: { decimals: 0, label: 'сум', symbol: 'сум' },
  USD: { decimals: 2, label: 'USD', symbol: '$' },
};

/**
 * Парсит ввод пользователя («1 234,56», «5 000 000») в minor-единицы.
 * Возвращает null для пустого/некорректного значения.
 * Для UZS дробная часть запрещена.
 */
export function parseAmountToMinor(input: string, currency: Currency): number | null {
  const cleaned = input.replace(/[\s ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const [intPart, frac = ''] = cleaned.split('.');
  const decimals = CURRENCY_META[currency].decimals;
  if (frac.length > decimals) {
    if (decimals === 0 || /[1-9]/.test(frac.slice(decimals))) return null;
  }
  const fracPadded = (frac + '00').slice(0, 2);
  const minor = Number(intPart) * MINOR + Number(fracPadded);
  if (!Number.isSafeInteger(minor)) return null;
  return minor;
}

/** minor → строка для поля ввода (без группировки): 123456 → «1234.56» / «1234». */
export function minorToInput(minor: number, currency: Currency): string {
  const decimals = CURRENCY_META[currency].decimals;
  const int = Math.trunc(minor / MINOR);
  const frac = String(minor % MINOR).padStart(2, '0');
  return decimals === 0 ? String(int) : `${int}.${frac}`;
}

const nbsp = ' ';

function groupDigits(n: string, sep: string): string {
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/**
 * Форматирование суммы: UZS — «5 000 000 сум», USD — «$1,250.00».
 * `sign: true` добавляет «+» для положительных (для доходов в списках).
 */
export function formatMoney(
  minor: number,
  currency: Currency,
  opts: { sign?: boolean } = {},
): string {
  const abs = Math.abs(minor);
  const sign = minor < 0 ? '−' : opts.sign && minor > 0 ? '+' : '';
  if (currency === 'UZS') {
    return `${sign}${groupDigits(String(Math.round(abs / MINOR)), nbsp)}${nbsp}сум`;
  }
  const int = groupDigits(String(Math.trunc(abs / MINOR)), ',');
  return `${sign}$${int}.${String(abs % MINOR).padStart(2, '0')}`;
}

/** Компактная запись для карточек: «5,2 млн», «$1.2K». */
export function formatCompact(minor: number, currency: Currency): string {
  const abs = Math.abs(minor) / MINOR;
  const sign = minor < 0 ? '−' : '';
  if (currency === 'UZS') {
    const fmt = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
    if (abs >= 1e9) return `${sign}${fmt(abs / 1e9)}${nbsp}млрд`;
    if (abs >= 1e6) return `${sign}${fmt(abs / 1e6)}${nbsp}млн`;
    if (abs >= 1e3) return `${sign}${fmt(abs / 1e3)}${nbsp}тыс.`;
    return `${sign}${Math.round(abs)}`;
  }
  const fmt = (v: number) => String(Math.round(v * 10) / 10);
  if (abs >= 1e9) return `${sign}$${fmt(abs / 1e9)}B`;
  if (abs >= 1e6) return `${sign}$${fmt(abs / 1e6)}M`;
  if (abs >= 1e3) return `${sign}$${fmt(abs / 1e3)}K`;
  return `${sign}$${fmt(abs)}`;
}
