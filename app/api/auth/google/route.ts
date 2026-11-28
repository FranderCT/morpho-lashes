import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  buildGoogleAuthUrl,
  sanitizeReturnTo,
} from "@/lib/google-oauth";

export async function GET(request: NextRequest) {
  const state = randomBytes(24).toString("base64url");
  const returnTo =
    sanitizeReturnTo(request.nextUrl.searchParams.get("returnTo")) ?? "";

  const response = NextResponse.redirect(buildGoogleAuthUrl(state));
  response.cookies.set(OAUTH_STATE_COOKIE, `${state}|${returnTo}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 60 * 10,
  });
  return response;
}
