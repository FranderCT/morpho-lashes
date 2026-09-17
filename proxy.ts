import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { verifyJwt } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const publicUserRoutes = new Set([
    "/api/users/login",
    "/api/users/logout",
    "/api/users/register",
  ]);

  if (publicUserRoutes.has(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyJwt(token) : null;

  if (!payload) {
    if (request.nextUrl.pathname.startsWith("/dashboard")) {
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const headers = new Headers(request.headers);
  headers.set("x-user-id", payload.idUser);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/api/users",
    "/api/users/:path*",
    "/api/assistant/:path*",
    "/api/appointments",
    "/api/appointments/:path*",
    "/api/services",
    "/api/services/:path*",
    "/dashboard/:path*",
  ],
};
