import { NextResponse } from "next/server";
import { setSubtaskDone } from "@/lib/tasks-repo";
import { badRequest, errorResponse, notFound } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => null);
    if (typeof body?.done !== "boolean") return badRequest("done должен быть boolean");
    const subtask = await setSubtaskDone(id, body.done);
    return subtask ? NextResponse.json({ subtask }) : notFound();
  } catch (e) {
    return errorResponse(e);
  }
}
