import { NextResponse } from "next/server";
import { extractTasks, isIsoDate } from "@/lib/ai";
import { insertTasks } from "@/lib/tasks-repo";
import { badRequest, errorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_TEXT = 4000;

/** Brain Dump: текст → Gemini (строгий JSON) → задачи в БД. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    // today — локальная дата пользователя, чтобы «завтра» считалось верно
    const today = isIsoDate(body?.today) ? body.today : new Date().toISOString().slice(0, 10);

    if (!text) return badRequest("Введите текст");
    if (text.length > MAX_TEXT) return badRequest(`Слишком длинный текст (максимум ${MAX_TEXT} символов)`);

    const parsed = await extractTasks(text, today);
    const tasks = await insertTasks(parsed, today);
    return NextResponse.json({ tasks }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
