"use client";

import { useDraggable } from "@dnd-kit/core";
import { formatDeadline } from "@/lib/dates";
import type { Task } from "@/lib/types";
import { CalendarIcon, CheckIcon, CloseIcon, ListIcon, SparkIcon, Spinner, TrashIcon } from "./icons";

export interface CardActions {
  onToggle: (task: Task) => void;
  onDelete: (task: Task) => void;
  onDeadline: (task: Task, deadline: string | null) => void;
  onBreakdown: (task: Task) => void;
  onToggleSubtask: (task: Task, subtaskId: string) => void;
}

interface Props extends CardActions {
  task: Task;
  today: string;
  breakingDown: boolean;
}

interface ViewProps extends Props {
  innerRef?: (el: HTMLElement | null) => void;
  dragProps?: Record<string, unknown>;
  dragging?: boolean;
  overlay?: boolean;
}

function Checkbox({ checked, onChange, label, small }: { checked: boolean; onChange: () => void; label: string; small?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={`checkbox ${checked ? "checked" : ""} ${small ? "small" : ""}`}
      onClick={onChange}
    >
      {checked && <CheckIcon />}
    </button>
  );
}

/** Draggable-карточка в квадранте. */
export function TaskCard(props: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.task.id });
  return <TaskCardView {...props} innerRef={setNodeRef} dragProps={{ ...listeners, ...attributes }} dragging={isDragging} />;
}

/** Копия под курсором (внутри DragOverlay) — без useDraggable, иначе id задвоится. */
export function TaskCardOverlay(props: Props) {
  return <TaskCardView {...props} overlay />;
}

function TaskCardView(props: ViewProps) {
  const { task, today, breakingDown, overlay, innerRef, dragProps, dragging } = props;

  const overdue = !task.done && task.deadline !== null && task.deadline < today;
  const subDone = task.subtasks.filter((s) => s.done).length;

  return (
    <article
      ref={innerRef}
      className={`task ${task.done ? "is-done" : ""} ${dragging ? "is-dragging" : ""} ${overlay ? "is-overlay" : ""}`}
      {...dragProps}
    >
      <div className="task-row">
        <Checkbox checked={task.done} onChange={() => props.onToggle(task)} label={`Отметить «${task.title}» выполненной`} />
        <h3 className="task-title">{task.title}</h3>
        <button
          type="button"
          className="icon-ghost danger"
          onClick={() => props.onDelete(task)}
          aria-label={`Удалить «${task.title}»`}
          title="Удалить"
        >
          <TrashIcon />
        </button>
      </div>

      <div className="task-meta">
        <span className="chip">{task.category}</span>

        <label className={`chip chip-date ${overdue ? "overdue" : ""} ${task.deadline ? "" : "empty"}`}>
          <CalendarIcon />
          <span>{task.deadline ? formatDeadline(task.deadline, today) : "Без срока"}</span>
          <input
            type="date"
            value={task.deadline ?? ""}
            onChange={(e) => props.onDeadline(task, e.target.value || null)}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker();
              } catch {}
            }}
            aria-label="Дедлайн"
          />
        </label>
        {task.deadline && (
          <button
            type="button"
            className="icon-ghost tiny"
            onClick={() => props.onDeadline(task, null)}
            aria-label="Убрать дедлайн"
            title="Убрать дедлайн"
          >
            <CloseIcon />
          </button>
        )}
      </div>

      {task.priorityReason && (
        <p className="reason" title="Обоснование приоритета от ИИ">
          <SparkIcon /> {task.priorityReason}
        </p>
      )}

      {task.subtasks.length > 0 && (
        <ul className="subtasks">
          {task.subtasks.map((s) => (
            <li key={s.id} className={s.done ? "is-done" : ""}>
              <Checkbox small checked={s.done} onChange={() => props.onToggleSubtask(task, s.id)} label={`Подзадача: ${s.title}`} />
              <span>{s.title}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="task-foot">
        <button type="button" className="btn btn-ghost" onClick={() => props.onBreakdown(task)} disabled={breakingDown}>
          {breakingDown ? <Spinner /> : <ListIcon />}
          {breakingDown ? "Разбиваю…" : task.subtasks.length ? "Разбить заново" : "Разбить на подзадачи"}
        </button>
        {task.subtasks.length > 0 && (
          <span className="muted sub-count">
            {subDone}/{task.subtasks.length}
          </span>
        )}
      </div>
    </article>
  );
}
