/** Клиентские утилиты: все даты — локальные, формат YYYY-MM-DD. */

const pad = (n: number) => String(n).padStart(2, "0");

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fromISO = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISO(new Date());

export const addDays = (iso: string, n: number) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

/** Дни недели (пн–вс), в которую входит iso. */
export function weekOf(iso: string): string[] {
  const d = fromISO(iso);
  const mondayOffset = (d.getDay() + 6) % 7;
  const monday = addDays(iso, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

const shortFmt = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" });
const weekdayFmt = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });

export const weekdayShort = (iso: string) => weekdayFmt.format(fromISO(iso));

export function formatDeadline(iso: string, today: string): string {
  if (iso === today) return "Сегодня";
  if (iso === addDays(today, 1)) return "Завтра";
  if (iso === addDays(today, -1)) return "Вчера";
  return shortFmt.format(fromISO(iso)).replace(".", "");
}
