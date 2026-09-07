import { NextRequest, NextResponse } from "next/server";
import {
  AssistantConfigurationError,
  AssistantProviderError,
  extractScheduleFromImage,
} from "@/modules/assistant/deepseek";
import { scheduleImportSchema } from "@/app/api/appointments/schedule-import/schema";
import { sanitizeScheduleItems } from "@/lib/schedule-week";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = scheduleImportSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const rawItems = await extractScheduleFromImage(parsed.data.imageDataUrl);
    const items = sanitizeScheduleItems(rawItems);
    return NextResponse.json({ items });
  } catch (error) {
    if (error instanceof AssistantConfigurationError) {
      return NextResponse.json(
        { error: "ASSISTANT_NOT_CONFIGURED" },
        { status: 503 }
      );
    }

    if (error instanceof AssistantProviderError) {
      if (error.status === 401 || error.status === 403) {
        return NextResponse.json(
          { error: "ASSISTANT_AUTH_ERROR" },
          { status: 503 }
        );
      }

      return NextResponse.json(
        { error: "ASSISTANT_PROVIDER_ERROR" },
        { status: 502 }
      );
    }

    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json({ error: "ASSISTANT_TIMEOUT" }, { status: 504 });
    }

    return NextResponse.json(
      { error: "ASSISTANT_INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
