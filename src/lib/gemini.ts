import "server-only";

/**
 * Тонкая обёртка над Gemini REST API со строгим JSON (Structured Output).
 * Ключ читается только из process.env на сервере и никогда не попадает на клиент.
 */

export class GeminiError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

// Подмножество OpenAPI-схемы, которое понимает Gemini
export type GeminiSchema = {
  type: "STRING" | "NUMBER" | "INTEGER" | "BOOLEAN" | "ARRAY" | "OBJECT";
  description?: string;
  nullable?: boolean;
  enum?: string[];
  items?: GeminiSchema;
  properties?: Record<string, GeminiSchema>;
  required?: string[];
  propertyOrdering?: string[];
  minItems?: number;
  maxItems?: number;
};

interface GenerateOptions {
  system: string;
  prompt: string;
  schema: GeminiSchema;
  temperature?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateJson<T = unknown>({
  system,
  prompt,
  schema,
  temperature = 0.2,
}: GenerateOptions): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiError("GEMINI_API_KEY не задан на сервере (см. .env.example)", 500);
  }
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const base = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com";
  const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature,
    },
  });

  let lastError: GeminiError | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(800 * attempt);

    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
        signal: AbortSignal.timeout(45_000),
        cache: "no-store",
      });
    } catch {
      lastError = new GeminiError("Не удалось связаться с Gemini (сеть или таймаут)", 504);
      continue;
    }

    if (res.status === 429 || res.status >= 500) {
      lastError = new GeminiError(
        res.status === 429 ? "Лимит запросов Gemini исчерпан, попробуйте позже" : "Сервис Gemini временно недоступен",
        res.status === 429 ? 429 : 502,
      );
      continue;
    }

    if (!res.ok) {
      let detail = "";
      try {
        detail = (await res.json())?.error?.message ?? "";
      } catch {}
      // Детали ошибки логируем на сервере, наружу — без ключа и внутренностей
      console.error("[gemini]", res.status, detail);
      throw new GeminiError(
        res.status === 400 || res.status === 403
          ? "Gemini отклонил запрос: проверьте GEMINI_API_KEY и название модели"
          : "Ошибка Gemini",
        502,
      );
    }

    const data = await res.json();
    const candidate = data?.candidates?.[0];
    const text: string | undefined = candidate?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
    if (!text) {
      const reason = data?.promptFeedback?.blockReason ?? candidate?.finishReason ?? "пустой ответ";
      throw new GeminiError(`Gemini не вернул результат (${reason})`, 502);
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      lastError = new GeminiError("Gemini вернул некорректный JSON", 502);
      continue;
    }
  }
  throw lastError ?? new GeminiError("Ошибка Gemini");
}
