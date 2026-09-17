import { NextRequest, NextResponse } from "next/server";
import { bookSlotSchema } from "@/app/api/public/appointments/schema";
import { bookSlot } from "@/app/api/public/appointments/repository";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ idSlot: string }> }
) {
  const [{ idSlot }, body] = await Promise.all([
    params,
    request.json().catch(() => null),
  ]);
  const parsed = bookSlotSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await bookSlot(idSlot, parsed.data);

  if ("error" in result) {
    if (result.error === "SERVICE_UNAVAILABLE") {
      return NextResponse.json(
        { error: "SERVICE_UNAVAILABLE" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "SLOT_UNAVAILABLE" }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
