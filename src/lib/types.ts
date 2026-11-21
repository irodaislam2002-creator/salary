export type QuadrantId = "q1" | "q2" | "q3" | "q4";

export const QUADRANTS: {
  id: QuadrantId;
  title: string;
  hint: string;
  urgent: boolean;
  important: boolean;
}[] = [
  { id: "q1", title: "Срочно и важно", hint: "Сделать сейчас", urgent: true, important: true },
  { id: "q2", title: "Не срочно и важно", hint: "Запланировать", urgent: false, important: true },
  { id: "q3", title: "Срочно и не важно", hint: "Делегировать / быстро", urgent: true, important: false },
  { id: "q4", title: "Не срочно и не важно", hint: "Отложить или удалить", urgent: false, important: false },
];

export const CATEGORIES = [
  "Работа",
  "Учёба",
  "Дом",
  "Здоровье",
  "Финансы",
  "Личное",
  "Покупки",
  "Другое",
] as const;

export type Category = (typeof CATEGORIES)[number];

export function quadrantFrom(urgent: boolean, important: boolean): QuadrantId {
  if (urgent && important) return "q1";
  if (!urgent && important) return "q2";
  if (urgent && !important) return "q3";
  return "q4";
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  done: boolean;
  position: number;
}

export interface Task {
  id: string;
  title: string;
  category: string;
  quadrant: QuadrantId;
  priorityReason: string;
  /** YYYY-MM-DD или null */
  deadline: string | null;
  done: boolean;
  /** Локальная дата пользователя (YYYY-MM-DD), когда задача была создана */
  createdDay: string;
  createdAt: string;
  subtasks: Subtask[];
}
