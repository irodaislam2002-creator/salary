import type { Task } from "./types";

/** День, к которому относится задача: дедлайн, а если его нет — день создания. */
export const dayOf = (t: Task) => t.deadline ?? t.createdDay;

export interface DayStat {
  total: number;
  done: number;
  /** 0–100, null если задач на день нет */
  percent: number | null;
}

export function statsForDay(tasks: Task[], day: string): DayStat {
  let total = 0;
  let done = 0;
  for (const t of tasks) {
    if (dayOf(t) !== day) continue;
    total++;
    if (t.done) done++;
  }
  return { total, done, percent: total === 0 ? null : Math.round((done / total) * 100) };
}
