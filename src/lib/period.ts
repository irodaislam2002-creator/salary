import { addMonths, isValidMonth, monthLabel, monthOf, monthRange } from './dates';

export type Period = {
  kind: 'month' | 'year';
  /** 'YYYY-MM' или 'YYYY' */
  key: string;
  label: string;
  from: string;
  to: string;
  /** Предыдущий период такой же длины — для дельты */
  prev: { from: string; to: string; label: string };
  /** Последний месяц периода (для динамики по месяцам) */
  endMonth: string;
};

type SP = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function monthPeriod(month: string): Period {
  const r = monthRange(month);
  const prevMonth = addMonths(month, -1);
  const pr = monthRange(prevMonth);
  return {
    kind: 'month',
    key: month,
    label: monthLabel(month),
    ...r,
    prev: { ...pr, label: monthLabel(prevMonth) },
    endMonth: month,
  };
}

function yearPeriod(year: number): Period {
  return {
    kind: 'year',
    key: String(year),
    label: `${year} год`,
    from: `${year}-01-01`,
    to: `${year}-12-31`,
    prev: { from: `${year - 1}-01-01`, to: `${year - 1}-12-31`, label: `${year - 1} год` },
    endMonth: `${year}-12`,
  };
}

/** Период из URL (`?m=2026-11` или `?y=2026`); по умолчанию — текущий месяц. */
export function parsePeriod(sp: SP, today: string): Period {
  const m = first(sp.m);
  if (m && isValidMonth(m)) return monthPeriod(m);
  const y = first(sp.y);
  if (y && /^\d{4}$/.test(y) && Number(y) >= 2000 && Number(y) <= 2100) {
    return yearPeriod(Number(y));
  }
  return monthPeriod(monthOf(today));
}

/** Соседний период (‹ ›). */
export function shiftPeriod(p: Period, delta: number): Period {
  return p.kind === 'month'
    ? monthPeriod(addMonths(p.key, delta))
    : yearPeriod(Number(p.key) + delta);
}

export function periodQuery(p: Period): string {
  return p.kind === 'month' ? `m=${p.key}` : `y=${p.key}`;
}
