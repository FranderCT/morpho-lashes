import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/src/lib/auth-cookie";
import { verifyJwt } from "@/src/lib/jwt";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyJwt(token) : null;

  if (!payload) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const headers = new Headers(request.headers);
  headers.set("x-user-id", payload.idUser);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/api/users/me"],
};
