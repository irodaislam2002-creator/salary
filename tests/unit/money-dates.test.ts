import { describe, expect, it } from 'vitest';
import { addMonths, dayLabel, lastMonths, monthRange } from '../../src/lib/dates';
import { formatCompact, formatMoney, minorToInput, parseAmountToMinor } from '../../src/lib/money';

describe('money', () => {
  it('парсит ввод в minor', () => {
    expect(parseAmountToMinor('5 000 000', 'UZS')).toBe(500_000_000);
    expect(parseAmountToMinor('1 234,56', 'USD')).toBe(123_456);
    expect(parseAmountToMinor('0.1', 'USD')).toBe(10);
    expect(parseAmountToMinor('', 'UZS')).toBeNull();
    expect(parseAmountToMinor('abc', 'USD')).toBeNull();
  });
  it('UZS не принимает дробную часть, USD — не более двух знаков', () => {
    expect(parseAmountToMinor('10,5', 'UZS')).toBeNull();
    expect(parseAmountToMinor('10,00', 'UZS')).toBeNull();
    expect(parseAmountToMinor('10', 'UZS')).toBe(1000);
    expect(parseAmountToMinor('1.234', 'USD')).toBeNull();
    expect(parseAmountToMinor('1.230', 'USD')).toBe(123);
  });
  it('0.1 + 0.2 не даёт ошибок округления', () => {
    const sum = parseAmountToMinor('0.1', 'USD')! + parseAmountToMinor('0.2', 'USD')!;
    expect(sum).toBe(30);
    expect(formatMoney(sum, 'USD')).toBe('$0.30');
  });
  it('форматирует суммы', () => {
    expect(formatMoney(500_000_000, 'UZS')).toBe('5 000 000 сум');
    expect(formatMoney(125_000, 'USD')).toBe('$1,250.00');
    expect(formatMoney(-125_000, 'USD')).toBe('−$1,250.00');
    expect(formatMoney(500, 'UZS', { sign: true })).toBe('+5 сум');
  });
  it('компактная запись и обратное преобразование', () => {
    expect(formatCompact(520_000_000, 'UZS')).toBe('5,2 млн');
    expect(formatCompact(120_000, 'USD')).toBe('$1.2K');
    expect(minorToInput(123_456, 'USD')).toBe('1234.56');
    expect(minorToInput(123_400, 'UZS')).toBe('1234');
  });
});

describe('dates', () => {
  it('границы месяца и високосный год', () => {
    expect(monthRange('2024-02')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(monthRange('2026-11').to).toBe('2026-11-30');
  });
  it('сдвиг месяцев через границу года', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
  });
  it('lastMonths возвращает n месяцев по возрастанию', () => {
    expect(lastMonths('2026-02', 4)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
  });
  it('dayLabel: сегодня / вчера / обычная дата', () => {
    expect(dayLabel('2026-11-14', '2026-11-14')).toBe('Сегодня, 14 ноября');
    expect(dayLabel('2026-11-13', '2026-11-14')).toBe('Вчера, 13 ноября');
    expect(dayLabel('2026-03-01', '2026-11-14')).toBe('1 марта');
    expect(dayLabel('2025-03-01', '2026-11-14')).toBe('1 марта 2025');
  });
});
