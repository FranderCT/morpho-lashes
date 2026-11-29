import { NextRequest, NextResponse } from "next/server";
import { holdSlot, releaseHold } from "@/app/api/public/appointments/repository";

type Context = { params: Promise<{ idSlot: string }> };

/** Aparta el horario 3 minutos para la persona con sesión. */
export async function POST(request: NextRequest, { params }: Context) {
  const idUser = request.headers.get("x-user-id");
  if (!idUser) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const result = await holdSlot((await params).idSlot, idUser);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json(result);
}

/** Lo suelta antes de tiempo (la clienta salió de la pantalla). */
export async function DELETE(request: NextRequest, { params }: Context) {
  const idUser = request.headers.get("x-user-id");
  if (!idUser) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  await releaseHold((await params).idSlot, idUser);
  return NextResponse.json({ ok: true });
}
