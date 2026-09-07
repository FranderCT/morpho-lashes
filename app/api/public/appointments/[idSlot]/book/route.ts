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

  const booked = await bookSlot(
    idSlot,
    parsed.data.customerName,
    parsed.data.customerPhone
  );

  if (!booked) {
    return NextResponse.json({ error: "SLOT_UNAVAILABLE" }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
