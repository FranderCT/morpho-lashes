import { NextResponse } from "next/server";
import { deleteSlot } from "@/app/api/appointments/repository";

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
