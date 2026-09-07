import { NextRequest, NextResponse } from "next/server";
import {
  AssistantConfigurationError,
  AssistantProviderError,
  createAssistantReply,
} from "@/modules/assistant/deepseek";
import { assistantChatSchema } from "@/modules/assistant/schema";

export async function POST(request: NextRequest) {
  if (!request.headers.get("x-user-id")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = assistantChatSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const result = await createAssistantReply(parsed.data.messages);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AssistantConfigurationError) {
      return NextResponse.json(
        { error: "ASSISTANT_NOT_CONFIGURED" },
        { status: 503 }
      );
    }

    if (error instanceof AssistantProviderError) {
      return NextResponse.json(
        { error: "ASSISTANT_PROVIDER_ERROR" },
        { status: 502 }
      );
    }

    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "ASSISTANT_TIMEOUT" },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "ASSISTANT_INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
