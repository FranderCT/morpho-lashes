import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, authCookieOptions } from "@/lib/auth-cookie";
import {
  OAUTH_STATE_COOKIE,
  exchangeCodeForProfile,
  sanitizeReturnTo,
} from "@/lib/google-oauth";
import { homePathForRole, isStaff } from "@/lib/roles";
import { signInWithGoogle } from "@/app/api/users/service";

function redirectToLogin(request: NextRequest, error: string) {
  const url = new URL("/login", request.url);
  url.searchParams.set("error", error);
  const response = NextResponse.redirect(url);
  response.cookies.delete({ name: OAUTH_STATE_COOKIE, path: "/api/auth/google" });
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const [expectedState, rawReturnTo] = (
    request.cookies.get(OAUTH_STATE_COOKIE)?.value ?? ""
  ).split("|");

  if (params.get("error")) return redirectToLogin(request, "GOOGLE_CANCELLED");
  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectToLogin(request, "GOOGLE_INVALID_STATE");
  }

  let result: Awaited<ReturnType<typeof signInWithGoogle>>;
  try {
    const profile = await exchangeCodeForProfile(code);
    result = await signInWithGoogle(profile);
  } catch (error) {
    console.error("[google-oauth]", error);
    return redirectToLogin(request, "GOOGLE_FAILED");
  }

  if ("error" in result) return redirectToLogin(request, result.error);

  const { user, token } = result;
  const returnTo = sanitizeReturnTo(rawReturnTo);
  // Una clienta nunca debe aterrizar en el dashboard.
  const destination =
    returnTo && (isStaff(user.role) || !returnTo.startsWith("/dashboard"))
      ? returnTo
      : homePathForRole(user.role);

  const response = NextResponse.redirect(new URL(destination, request.url));
  response.cookies.set(AUTH_COOKIE_NAME, token, authCookieOptions);
  response.cookies.delete({ name: OAUTH_STATE_COOKIE, path: "/api/auth/google" });
  return response;
}
