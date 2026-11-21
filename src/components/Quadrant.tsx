"use client";

import { useDroppable } from "@dnd-kit/core";
import type { Task } from "@/lib/types";
import { QUADRANTS, type QuadrantId } from "@/lib/types";
import { TaskCard, type CardActions } from "./TaskCard";

interface Props extends CardActions {
  id: QuadrantId;
  tasks: Task[];
  today: string;
  breakdownIds: Set<string>;
}

export function Quadrant({ id, tasks, today, breakdownIds, ...actions }: Props) {
  const meta = QUADRANTS.find((q) => q.id === id)!;
  const { setNodeRef, isOver } = useDroppable({ id });
  const open = tasks.filter((t) => !t.done).length;

  return (
    <section ref={setNodeRef} className={`quadrant ${id} ${isOver ? "is-over" : ""}`} aria-label={meta.title}>
      <header className="quadrant-head">
        <span className="dot" />
        <h2>{meta.title}</h2>
        <span className="quadrant-hint">{meta.hint}</span>
        <span className="count" title="Открытых задач">{open}</span>
      </header>

      <div className="quadrant-body">
        {tasks.length === 0 ? (
          <div className="empty">Перетащите задачу сюда</div>
        ) : (
          tasks.map((t) => (
            <TaskCard key={t.id} task={t} today={today} breakingDown={breakdownIds.has(t.id)} {...actions} />
          ))
        )}
      </div>
    </section>
  );
}
