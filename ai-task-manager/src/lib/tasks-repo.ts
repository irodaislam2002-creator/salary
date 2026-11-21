import "server-only";
import { randomUUID } from "node:crypto";
import type { Row } from "@libsql/client";
import { db } from "./db";
import type { QuadrantId, Subtask, Task } from "./types";

const mapSubtask = (r: Row): Subtask => ({
  id: String(r.id),
  taskId: String(r.task_id),
  title: String(r.title),
  done: Number(r.done) === 1,
  position: Number(r.position),
});

const mapTask = (r: Row, subtasks: Subtask[]): Task => ({
  id: String(r.id),
  title: String(r.title),
  category: String(r.category),
  quadrant: String(r.quadrant) as QuadrantId,
  priorityReason: String(r.priority_reason),
  deadline: r.deadline == null ? null : String(r.deadline),
  done: Number(r.done) === 1,
  createdDay: String(r.created_day),
  createdAt: String(r.created_at),
  subtasks,
});

async function attachSubtasks(taskRows: Row[]): Promise<Task[]> {
  const client = await db();
  const subRes = await client.execute("SELECT * FROM subtasks ORDER BY position, rowid");
  const byTask = new Map<string, Subtask[]>();
  for (const r of subRes.rows) {
    const s = mapSubtask(r);
    const list = byTask.get(s.taskId) ?? [];
    list.push(s);
    byTask.set(s.taskId, list);
  }
  return taskRows.map((r) => mapTask(r, byTask.get(String(r.id)) ?? []));
}

export async function listTasks(): Promise<Task[]> {
  const client = await db();
  const res = await client.execute(
    "SELECT * FROM tasks ORDER BY done, deadline IS NULL, deadline, created_at, rowid",
  );
  return attachSubtasks(res.rows);
}

export async function getTask(id: string): Promise<Task | null> {
  const client = await db();
  const res = await client.execute({ sql: "SELECT * FROM tasks WHERE id = ?", args: [id] });
  if (res.rows.length === 0) return null;
  const subs = await client.execute({
    sql: "SELECT * FROM subtasks WHERE task_id = ? ORDER BY position, rowid",
    args: [id],
  });
  return mapTask(res.rows[0], subs.rows.map(mapSubtask));
}

export interface NewTask {
  title: string;
  category: string;
  quadrant: QuadrantId;
  priorityReason: string;
  deadline: string | null;
}

export async function insertTasks(items: NewTask[], createdDay: string): Promise<Task[]> {
  if (items.length === 0) return [];
  const client = await db();
  const ids = items.map(() => randomUUID());
  await client.batch(
    items.map((t, i) => ({
      sql: `INSERT INTO tasks (id, title, category, quadrant, priority_reason, deadline, created_day)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [ids[i], t.title, t.category, t.quadrant, t.priorityReason, t.deadline, createdDay],
    })),
    "write",
  );
  const created: Task[] = [];
  for (const id of ids) {
    const t = await getTask(id);
    if (t) created.push(t);
  }
  return created;
}

export interface TaskPatch {
  done?: boolean;
  quadrant?: QuadrantId;
  deadline?: string | null;
  title?: string;
}

export async function updateTask(id: string, patch: TaskPatch): Promise<Task | null> {
  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  if (patch.done !== undefined) {
    sets.push("done = ?");
    args.push(patch.done ? 1 : 0);
  }
  if (patch.quadrant !== undefined) {
    sets.push("quadrant = ?");
    args.push(patch.quadrant);
  }
  if (patch.deadline !== undefined) {
    sets.push("deadline = ?");
    args.push(patch.deadline);
  }
  if (patch.title !== undefined) {
    sets.push("title = ?");
    args.push(patch.title);
  }
  if (sets.length > 0) {
    const client = await db();
    await client.execute({ sql: `UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`, args: [...args, id] });
  }
  return getTask(id);
}

export async function deleteTask(id: string): Promise<void> {
  const client = await db();
  await client.batch(
    [
      { sql: "DELETE FROM subtasks WHERE task_id = ?", args: [id] },
      { sql: "DELETE FROM tasks WHERE id = ?", args: [id] },
    ],
    "write",
  );
}

export async function replaceSubtasks(taskId: string, titles: string[]): Promise<Task | null> {
  const client = await db();
  await client.batch(
    [
      { sql: "DELETE FROM subtasks WHERE task_id = ?", args: [taskId] },
      ...titles.map((title, i) => ({
        sql: "INSERT INTO subtasks (id, task_id, title, position) VALUES (?, ?, ?, ?)",
        args: [randomUUID(), taskId, title, i] as (string | number)[],
      })),
    ],
    "write",
  );
  return getTask(taskId);
}

export async function setSubtaskDone(id: string, done: boolean): Promise<Subtask | null> {
  const client = await db();
  await client.execute({ sql: "UPDATE subtasks SET done = ? WHERE id = ?", args: [done ? 1 : 0, id] });
  const res = await client.execute({ sql: "SELECT * FROM subtasks WHERE id = ?", args: [id] });
  return res.rows.length ? mapSubtask(res.rows[0]) : null;
}
