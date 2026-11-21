"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { todayISO } from "@/lib/dates";
import { dayOf } from "@/lib/progress";
import { QUADRANTS, type QuadrantId, type Task } from "@/lib/types";
import { BrainDump } from "./BrainDump";
import { DayProgress } from "./DayProgress";
import { Quadrant } from "./Quadrant";
import { TaskCardOverlay } from "./TaskCard";

type Notice = { kind: "error" | "info"; text: string } | null;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? `Ошибка ${res.status}`);
  return data as T;
}

const sortTasks = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) ||
  (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") ||
  a.createdAt.localeCompare(b.createdAt);

export function TaskApp() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [breakdownIds, setBreakdownIds] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flash = useCallback((n: NonNullable<Notice>) => {
    setNotice(n);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 5000);
  }, []);
  const fail = useCallback((e: unknown) => flash({ kind: "error", text: e instanceof Error ? e.message : "Что-то пошло не так" }), [flash]);

  // Локальная «сегодня» и первичная загрузка
  useEffect(() => {
    setToday(todayISO());
    api<{ tasks: Task[] }>("/api/tasks")
      .then((d) => setTasks(d.tasks))
      .catch(fail)
      .finally(() => setLoading(false));
  }, [fail]);

  // Если вкладка открыта через полночь — обновить «сегодня»
  useEffect(() => {
    const id = setInterval(() => setToday(todayISO()), 60_000);
    return () => clearInterval(id);
  }, []);

  const replaceTask = useCallback(
    (t: Task) => setTasks((prev) => prev.map((x) => (x.id === t.id ? t : x))),
    [],
  );

  /** Оптимистичное изменение с откатом при ошибке. */
  const mutate = useCallback(
    async (id: string, optimistic: (t: Task) => Task, request: () => Promise<unknown>) => {
      let snapshot: Task | undefined;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          snapshot = t;
          return optimistic(t);
        }),
      );
      try {
        await request();
      } catch (e) {
        if (snapshot) replaceTask(snapshot);
        fail(e);
      }
    },
    [fail, replaceTask],
  );

  const patchTask = (id: string, body: object) =>
    api(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) });

  const actions = {
    onToggle: (t: Task) => mutate(t.id, (x) => ({ ...x, done: !x.done }), () => patchTask(t.id, { done: !t.done })),
    onDeadline: (t: Task, deadline: string | null) =>
      mutate(t.id, (x) => ({ ...x, deadline }), () => patchTask(t.id, { deadline })),
    onDelete: async (t: Task) => {
      const prev = tasks;
      setTasks((p) => p.filter((x) => x.id !== t.id));
      try {
        await api(`/api/tasks/${t.id}`, { method: "DELETE" });
      } catch (e) {
        setTasks(prev);
        fail(e);
      }
    },
    onToggleSubtask: (t: Task, subtaskId: string) => {
      const target = t.subtasks.find((s) => s.id === subtaskId);
      if (!target) return;
      const done = !target.done;
      return mutate(
        t.id,
        (x) => ({ ...x, subtasks: x.subtasks.map((s) => (s.id === subtaskId ? { ...s, done } : s)) }),
        () => api(`/api/subtasks/${subtaskId}`, { method: "PATCH", body: JSON.stringify({ done }) }),
      );
    },
    onBreakdown: async (t: Task) => {
      setBreakdownIds((s) => new Set(s).add(t.id));
      try {
        const { task } = await api<{ task: Task }>(`/api/tasks/${t.id}/breakdown`, { method: "POST" });
        replaceTask(task);
      } catch (e) {
        fail(e);
      } finally {
        setBreakdownIds((s) => {
          const n = new Set(s);
          n.delete(t.id);
          return n;
        });
      }
    },
  };

  const parseText = async (text: string): Promise<boolean> => {
    setParsing(true);
    try {
      const { tasks: created } = await api<{ tasks: Task[] }>("/api/tasks/parse", {
        method: "POST",
        body: JSON.stringify({ text, today: todayISO() }),
      });
      if (created.length === 0) {
        flash({ kind: "info", text: "ИИ не нашёл в тексте задач" });
        return false;
      }
      setTasks((prev) => [...prev, ...created]);
      flash({ kind: "info", text: `Добавлено задач: ${created.length}` });
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      setParsing(false);
    }
  };

  // ── drag & drop ──
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));
  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    if (!e.over) return;
    const id = String(e.active.id);
    const quadrant = String(e.over.id) as QuadrantId;
    const task = tasks.find((t) => t.id === id);
    if (!task || task.quadrant === quadrant || !QUADRANTS.some((q) => q.id === quadrant)) return;
    void mutate(id, (x) => ({ ...x, quadrant }), () => patchTask(id, { quadrant }));
  };

  const visible = useMemo(
    () => (selectedDay ? tasks.filter((t) => dayOf(t) === selectedDay) : tasks),
    [tasks, selectedDay],
  );
  const byQuadrant = useMemo(() => {
    const map: Record<QuadrantId, Task[]> = { q1: [], q2: [], q3: [], q4: [] };
    for (const t of visible) map[t.quadrant].push(t);
    for (const q of Object.keys(map) as QuadrantId[]) map[q].sort(sortTasks);
    return map;
  }, [visible]);

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : undefined;

  return (
    <main className="app">
      <header className="topbar">
        <h1>
          <span className="logo" /> Задачи
        </h1>
        <span className="muted">Матрица Эйзенхауэра с ИИ</span>
      </header>

      <BrainDump busy={parsing} onSubmit={parseText} />

      {today && <DayProgress tasks={tasks} today={today} selectedDay={selectedDay} onSelect={setSelectedDay} />}

      {selectedDay && (
        <div className="filter-note">
          Показаны задачи на выбранный день ·{" "}
          <button type="button" className="link" onClick={() => setSelectedDay(null)}>
            показать все
          </button>
        </div>
      )}

      {loading || !today ? (
        <div className="muted center">Загрузка…</div>
      ) : (
        <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
          <div className="matrix">
            {QUADRANTS.map((q) => (
              <Quadrant
                key={q.id}
                id={q.id}
                tasks={byQuadrant[q.id]}
                today={today}
                breakdownIds={breakdownIds}
                {...actions}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={{ duration: 160 }}>
            {activeTask && (
              <TaskCardOverlay task={activeTask} today={today} breakingDown={false} {...actions} />
            )}
          </DragOverlay>
        </DndContext>
      )}

      {notice && (
        <div className={`toast ${notice.kind}`} role="status" onClick={() => setNotice(null)}>
          {notice.text}
        </div>
      )}
    </main>
  );
}
