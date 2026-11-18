export type Delta = {
  /** Изменение в minor-единицах (cur − prev) */
  diff: number;
  /** Процент к предыдущему периоду; null, если предыдущее значение 0 */
  percent: number | null;
  direction: 'up' | 'down' | 'flat';
};

/** Дельта текущего значения к предыдущему. */
export function computeDelta(cur: number, prev: number): Delta {
  const diff = cur - prev;
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  const percent = prev === 0 ? null : Math.round((diff / Math.abs(prev)) * 100);
  return { diff, percent, direction };
}

export type CategoryTotal = {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  total: number;
};

export type DonutSlice = {
  /** null — сегмент «Остальное» */
  categoryId: string | null;
  name: string;
  icon: string | null;
  color: string | null;
  total: number;
  share: number;
  /** Категории, свёрнутые в «Остальное» */
  merged?: CategoryTotal[];
};

/**
 * Группирует категории для donut: не более `maxParts` крупных сегментов,
 * всё, что меньше `minShare` от общей суммы, и «хвост» сворачивается в «Остальное».
 * Если свёрнута только одна категория — показывается как есть.
 */
export function groupSlices(
  rows: CategoryTotal[],
  opts: { minShare?: number; maxParts?: number } = {},
): DonutSlice[] {
  const { minShare = 0.03, maxParts = 6 } = opts;
  const sorted = rows.filter((r) => r.total > 0).sort((a, b) => b.total - a.total);
  const sum = sorted.reduce((s, r) => s + r.total, 0);
  if (sum === 0) return [];

  const main: CategoryTotal[] = [];
  const rest: CategoryTotal[] = [];
  sorted.forEach((r, i) => {
    if (i < maxParts && r.total / sum >= minShare) main.push(r);
    else rest.push(r);
  });
  if (rest.length === 1) main.push(rest.pop()!);

  const slices: DonutSlice[] = main
    .sort((a, b) => b.total - a.total)
    .map((r) => ({ ...r, share: r.total / sum }));
  if (rest.length > 0) {
    const total = rest.reduce((s, r) => s + r.total, 0);
    slices.push({
      categoryId: null,
      name: 'Остальное',
      icon: null,
      color: null,
      total,
      share: total / sum,
      merged: rest,
    });
  }
  return slices;
}
