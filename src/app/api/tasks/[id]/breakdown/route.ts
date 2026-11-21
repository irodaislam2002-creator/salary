import { NextResponse } from "next/server";
import { breakDownTask } from "@/lib/ai";
import { getTask, replaceSubtasks } from "@/lib/tasks-repo";
import { errorResponse, notFound } from "@/lib/http";
import { GeminiError } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

/** Разбивает задачу на подзадачи через Gemini и заменяет ими текущие. */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const task = await getTask(id);
    if (!task) return notFound();

    const titles = await breakDownTask(task);
    if (titles.length === 0) throw new GeminiError("Не удалось разбить задачу, попробуйте ещё раз", 502);

    const updated = await replaceSubtasks(id, titles);
    return NextResponse.json({ task: updated });
  } catch (e) {
    return errorResponse(e);
  }
}
