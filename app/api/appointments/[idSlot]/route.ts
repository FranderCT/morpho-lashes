import { NextResponse } from "next/server";
import { deleteSlot, releaseSlot } from "@/app/api/appointments/repository";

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

/** Liberar una reserva: el horario vuelve a AVAILABLE sin borrar el slot. */
export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ idSlot: string }> }
) {
  const { idSlot } = await params;
  const released = await releaseSlot(idSlot);

  if (!released) {
    return NextResponse.json({ error: "NOT_BOOKED" }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
