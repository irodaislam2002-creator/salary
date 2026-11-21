import { NextResponse } from "next/server";
import { isIsoDate } from "@/lib/ai";
import { deleteTask, updateTask, type TaskPatch } from "@/lib/tasks-repo";
import { badRequest, errorResponse, notFound } from "@/lib/http";
import type { QuadrantId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const QUADRANT_IDS: QuadrantId[] = ["q1", "q2", "q3", "q4"];

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return badRequest("Некорректное тело запроса");

    const patch: TaskPatch = {};
    if ("done" in body) {
      if (typeof body.done !== "boolean") return badRequest("done должен быть boolean");
      patch.done = body.done;
    }
    if ("quadrant" in body) {
      if (!QUADRANT_IDS.includes(body.quadrant)) return badRequest("Неизвестный квадрант");
      patch.quadrant = body.quadrant;
    }
    if ("deadline" in body) {
      if (body.deadline !== null && !isIsoDate(body.deadline)) return badRequest("Дедлайн: YYYY-MM-DD или null");
      patch.deadline = body.deadline;
    }
    if ("title" in body) {
      if (typeof body.title !== "string" || !body.title.trim()) return badRequest("Пустое название");
      patch.title = body.title.trim().slice(0, 200);
    }

    const task = await updateTask(id, patch);
    return task ? NextResponse.json({ task }) : notFound();
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await deleteTask(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
