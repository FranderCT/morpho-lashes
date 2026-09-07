import type { AssistantMessage } from "@/modules/assistant/schema";

const DEFAULT_BASE_URL = "https://api.deepseek.com";
const DEFAULT_MODEL = "deepseek-v4-flash";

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
