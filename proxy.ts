import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { verifyJwt } from "@/lib/jwt";
import { canManageUsers, isStaff, type Role } from "@/lib/roles";

const publicUserRoutes = new Set([
  "/api/users/login",
  "/api/users/logout",
  "/api/users/register",
]);

/** Rutas a las que cualquier usuario con sesión (incluidas clientas) puede entrar. */
function isAnyRoleRoute(pathname: string) {
  return (
    pathname === "/api/users/me" ||
    pathname.startsWith("/api/public/appointments/") // reservar requiere sesión
  );
}

function isSuperAdminRoute(pathname: string) {
  return (
    pathname === "/dashboard/users" ||
    pathname.startsWith("/dashboard/users/") ||
    pathname === "/api/users" ||
    pathname.startsWith("/api/users/")
  );
}

function isAllowed(role: Role, pathname: string) {
  if (isAnyRoleRoute(pathname)) return true;
  if (isSuperAdminRoute(pathname)) return canManageUsers(role);
  return isStaff(role);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Nunca confiar en cabeceras de identidad enviadas por el cliente.
  const headers = new Headers(request.headers);
  headers.delete("x-user-id");
  headers.delete("x-user-role");

  if (publicUserRoutes.has(pathname)) {
    return NextResponse.next({ request: { headers } });
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyJwt(token) : null;
  const isPage = pathname.startsWith("/dashboard");

  if (!payload) {
    if (isPage) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("returnTo", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  if (!isAllowed(payload.role, pathname)) {
    if (isPage) {
      const fallback = isStaff(payload.role) ? "/dashboard" : "/agendar";
      return NextResponse.redirect(new URL(fallback, request.url));
    }
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  headers.set("x-user-id", payload.idUser);
  headers.set("x-user-role", payload.role);

  return NextResponse.next({ request: { headers } });
}

/**
 * Auth por cookie de sesión web.
 * No incluir /api/mcp, /api/oauth/* ni /.well-known/*: el conector Claude
 * usa Bearer OAuth (MCP), no la cookie Morpho.
 */
export const config = {
  matcher: [
    "/api/users",
    "/api/users/:path*",
    "/api/assistant/:path*",
    "/api/billing/:path*",
    "/api/appointments",
    "/api/appointments/:path*",
    "/api/services",
    "/api/services/:path*",
    "/api/public/appointments/:idSlot/book",
    "/api/public/appointments/:idSlot/hold",
    "/dashboard/:path*",
  ],
};
