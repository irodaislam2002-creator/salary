"use client";

import { weekOf, weekdayShort } from "@/lib/dates";
import { statsForDay } from "@/lib/progress";
import type { Task } from "@/lib/types";

interface Props {
  tasks: Task[];
  today: string;
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
}

const R = 15;
const C = 2 * Math.PI * R;

function Ring({ percent, active }: { percent: number | null; active: boolean }) {
  const p = percent ?? 0;
  return (
    <svg viewBox="0 0 36 36" className="ring" aria-hidden>
      <circle cx="18" cy="18" r={R} className="ring-track" />
      <circle
        cx="18"
        cy="18"
        r={R}
        className={`ring-value ${p === 100 ? "full" : ""} ${active ? "active" : ""}`}
        strokeDasharray={C}
        strokeDashoffset={C * (1 - p / 100)}
        transform="rotate(-90 18 18)"
      />
    </svg>
  );
}

export function DayProgress({ tasks, today, selectedDay, onSelect }: Props) {
  const todayStat = statsForDay(tasks, today);
  const days = weekOf(today);

  return (
    <section className="card progress" aria-label="Прогресс по дням">
      <div className="progress-today">
        <div className={`progress-number ${todayStat.percent === null ? "none" : ""}`}>
          {todayStat.percent === null ? "—" : `${todayStat.percent}`}
          {todayStat.percent !== null && <small>%</small>}
        </div>
        <div>
          <div className="progress-title">Прогресс сегодня</div>
          <div className="muted">
            {todayStat.total === 0 ? "На сегодня задач нет" : `Выполнено ${todayStat.done} из ${todayStat.total}`}
          </div>
        </div>
      </div>

      <div className="week" role="group" aria-label="Неделя">
        {days.map((day) => {
          const s = statsForDay(tasks, day);
          const isToday = day === today;
          const selected = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              className={`day ${isToday ? "is-today" : ""} ${selected ? "is-selected" : ""}`}
              onClick={() => onSelect(selected ? null : day)}
              title={s.total ? `${s.done} из ${s.total} выполнено` : "Задач нет"}
              aria-pressed={selected}
            >
              <span className="day-name">{weekdayShort(day)}</span>
              <span className="ring-wrap">
                <Ring percent={s.percent} active={isToday} />
                <span className="ring-num">{day.slice(8)}</span>
              </span>
              <span className={`day-pct ${s.percent === null ? "none" : ""}`}>
                {s.percent === null ? "—" : `${s.percent}%`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
