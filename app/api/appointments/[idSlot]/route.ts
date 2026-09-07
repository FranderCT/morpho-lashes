import { NextResponse } from "next/server";
import {
  confirmSlot,
  deleteSlot,
  releaseSlot,
} from "@/app/api/appointments/repository";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ idSlot: string }> }
) {
  const { idSlot } = await params;

  try {
    await deleteSlot(idSlot);
  } catch {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

/**
 * Cambia el estado de una reserva.
 * Body: { action: "release" | "confirm" }. Sin body, libera (compat).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ idSlot: string }> }
) {
  const { idSlot } = await params;
  const body = await request.json().catch(() => null);
  const action = body?.action ?? "release";

  const ok =
    action === "confirm"
      ? await confirmSlot(idSlot)
      : await releaseSlot(idSlot);

  if (!ok) {
    return NextResponse.json({ error: "NOT_BOOKED" }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
