import { NextRequest, NextResponse } from "next/server";
import { createSlotSchema } from "@/app/api/appointments/schema";
import { createSlot, listSlots } from "@/app/api/appointments/repository";

export async function GET() {
  const slots = await listSlots();
  return NextResponse.json({ slots });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createSlotSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const slot = await createSlot(new Date(parsed.data.startAt));
  return NextResponse.json({ slot }, { status: 201 });
}
