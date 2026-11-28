import type { AssistantMessage } from "@/modules/assistant/schema";
import type { RawScheduleItem } from "@/lib/schedule-week";

const DEFAULT_BASE_URL = "https://api.deepseek.com";
// `deepseek-flash` es el único modelo con visión (los alias v4-flash* están retirados).
const DEFAULT_MODEL = "deepseek-flash";
const DEFAULT_VISION_MODEL = "deepseek-flash";

const SYSTEM_PROMPT = `Eres el asistente interno de Morpho Lashes.
Ayuda al equipo a redactar respuestas, organizar información y resolver dudas relacionadas con el negocio.
Responde en el idioma del usuario de forma clara y concisa.
No inventes precios, disponibilidad, citas, políticas ni datos del negocio. Si falta información, indícalo y recomienda verificarla.
No presentes orientación médica como diagnóstico; ante síntomas o reacciones, recomienda consultar a un profesional de salud.`;

type DeepSeekResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
};

export class AssistantConfigurationError extends Error {}

/** La clave de `.env.example` cuenta como no configurada. */
function getApiKey(): string {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey || apiKey.startsWith("replace-with")) {
    throw new AssistantConfigurationError("La variable DEEPSEEK_API_KEY no está configurada.");
  }
  return apiKey;
}
export class AssistantProviderError extends Error {
  constructor(public readonly status: number) {
    super("DeepSeek no pudo completar la solicitud.");
  }
}

export async function createAssistantReply(messages: AssistantMessage[]) {
  const apiKey = getApiKey();

  const baseUrl = (process.env.DEEPSEEK_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/$/,
    ""
  );
  const model = process.env.DEEPSEEK_MODEL ?? DEFAULT_MODEL;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      thinking: { type: "disabled" },
      temperature: 0.4,
      max_tokens: 1_000,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new AssistantProviderError(response.status);
  }

  const data = (await response.json()) as DeepSeekResponse;
  const message = data.choices?.[0]?.message?.content?.trim();

  if (!message) {
    throw new AssistantProviderError(502);
  }

  return {
    message,
    model,
    usage: data.usage ?? null,
  };
}

const SCHEDULE_VISION_PROMPT = `Eres un lector de horarios para un salón de pestañas. La imagen anuncia citas disponibles: puede ser una historia de Instagram, un flyer, una captura de pantalla, un calendario o una nota escrita a mano.

Extrae CADA hora disponible y el día de la semana al que pertenece.
- "day": día de la semana en español y en mayúsculas: LUNES, MARTES, MIERCOLES, JUEVES, VIERNES, SABADO o DOMINGO. Si la imagen usa abreviaturas (LUN, MIÉ, SÁB…), conviértelas al nombre completo.
- "time": hora en formato 24 horas HH:MM. "6:30 PM" → "18:30", "9 am" → "09:00", "12 md" → "12:00". Si aparece un rango ("9 a 12"), usa solo la hora de inicio.
- "date": número del día del mes si aparece junto al día (por ejemplo "LUNES 30" → 30); si no aparece, null.
- Ignora horas tachadas, marcadas como ocupadas, agotadas o reservadas.
- No inventes días ni horas que no se vean en la imagen.

Responde EXCLUSIVAMENTE con un objeto JSON válido, sin markdown ni texto adicional, con esta forma exacta:
{"items":[{"day":"LUNES","time":"18:30","date":30}]}
Si no hay ninguna cita disponible legible, responde {"items":[]}.`;

function extractJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new AssistantProviderError(502);
  }
  return text.slice(start, end + 1);
}

export async function extractScheduleFromImage(
  imageDataUrl: string
): Promise<RawScheduleItem[]> {
  const apiKey = getApiKey();

  const baseUrl = (process.env.DEEPSEEK_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/$/,
    ""
  );
  const model = process.env.DEEPSEEK_VISION_MODEL ?? DEFAULT_VISION_MODEL;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: SCHEDULE_VISION_PROMPT },
            { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
          ],
        },
      ],
      // Extracción literal: sin razonamiento (más rápido y barato).
      thinking: { type: "disabled" },
      temperature: 0,
      max_tokens: 2_000,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(45_000),
  });

  if (!response.ok) {
    throw new AssistantProviderError(response.status);
  }

  const data = (await response.json()) as DeepSeekResponse;
  const content = data.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new AssistantProviderError(502);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonObject(content));
  } catch {
    throw new AssistantProviderError(502);
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !Array.isArray((parsed as { items?: unknown }).items)
  ) {
    throw new AssistantProviderError(502);
  }

  return (parsed as { items: unknown[] }).items.flatMap((item): RawScheduleItem[] => {
    if (typeof item !== "object" || item === null) return [];
    const { day, time, date } = item as { day?: unknown; time?: unknown; date?: unknown };
    if (typeof day !== "string" || typeof time !== "string") return [];
    return [{ day, time, date: typeof date === "number" ? date : null }];
  });
}
