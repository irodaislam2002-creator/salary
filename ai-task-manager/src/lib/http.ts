import "server-only";
import { NextResponse } from "next/server";
import { GeminiError } from "./gemini";

export function errorResponse(e: unknown) {
  if (e instanceof GeminiError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  console.error(e);
  return NextResponse.json({ error: "Внутренняя ошибка сервера" }, { status: 500 });
}

export const badRequest = (message: string) => NextResponse.json({ error: message }, { status: 400 });
export const notFound = () => NextResponse.json({ error: "Не найдено" }, { status: 404 });
