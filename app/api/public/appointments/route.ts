import { NextRequest, NextResponse } from "next/server";
import { listAvailableSlots, msUntilNextRelease } from "@/app/api/public/appointments/repository";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { verifyJwt } from "@/lib/jwt";

export async function GET(request: NextRequest) {
  // Ruta pública (fuera del proxy): la sesión se lee de la cookie, nunca de cabeceras del navegador.
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const idUser = (token ? await verifyJwt(token) : null)?.idUser;

  const [slots, nextReleaseInMs] = await Promise.all([
    listAvailableSlots(idUser),
    msUntilNextRelease(idUser),
  ]);
  return NextResponse.json({ slots, nextReleaseInMs });
}
