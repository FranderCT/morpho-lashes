import { NextRequest, NextResponse } from "next/server";
import { getStudioSettings, saveStudioSettings } from "@/app/api/billing/repository";
import { loyaltySettingsSchema } from "@/app/api/billing/schema";
import { isStaff, type Role } from "@/lib/roles";

function isAllowed(request: NextRequest) {
  return isStaff(request.headers.get("x-user-role") as Role | null);
}

export async function GET(request: NextRequest) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  return NextResponse.json({ settings: await getStudioSettings() });
}

export async function PUT(request: NextRequest) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = loyaltySettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  return NextResponse.json({ settings: await saveStudioSettings(parsed.data) });
}
