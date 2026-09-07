import type { AssistantMessage } from "@/modules/assistant/schema";
import type { RawScheduleItem } from "@/lib/schedule-week";

const DEFAULT_BASE_URL = "https://api.deepseek.com";
const DEFAULT_MODEL = "deepseek-v4-flash";
const DEFAULT_VISION_MODEL = "deepseek-v4-flash-vision-exp";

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
export class AssistantProviderError extends Error {
  constructor(public readonly status: number) {
    super("DeepSeek no pudo completar la solicitud.");
  }
}

export async function createAssistantReply(messages: AssistantMessage[]) {
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    throw new AssistantConfigurationError(
      "La variable DEEPSEEK_API_KEY no está configurada."
    );
  }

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

const SCHEDULE_VISION_PROMPT = `Analiza esta imagen de una publicación de Instagram Stories de un salón de pestañas. Muestra el título "CITAS DISPONIBLES" y, debajo, por cada día de la semana (LUNES, MARTES, MIÉRCOLES, JUEVES, VIERNES, SÁBADO, DOMINGO), una o más burbujas con horas en formato 12 horas (ej: "6:30 PM", "9:00 AM").

Extrae TODOS los días y horas visibles. Responde EXCLUSIVAMENTE con un JSON válido, sin texto adicional, sin markdown, con esta forma exacta:
{"items":[{"day":"LUNES","time":"18:30"}]}

El campo "day" debe ser el nombre del día en mayúsculas tal como aparece en la imagen. El campo "time" debe estar en formato 24 horas HH:MM. Si un día no tiene ninguna hora visible, omítelo. Si no puedes identificar ninguna cita disponible, responde {"items":[]}.`;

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
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    throw new AssistantConfigurationError(
      "La variable DEEPSEEK_API_KEY no está configurada."
    );
  }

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
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
      temperature: 0,
      max_tokens: 1_000,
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

  return (parsed as { items: unknown[] }).items.filter(
    (item): item is RawScheduleItem =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as RawScheduleItem).day === "string" &&
      typeof (item as RawScheduleItem).time === "string"
  );
}
