import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, authCookieOptions } from "@/src/lib/auth-cookie";
import { loginSchema } from "@/app/api/users/schema";
import { loginUser, toPublicUser } from "@/app/api/users/service";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await loginUser(parsed.data);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  const response = NextResponse.json({ user: toPublicUser(result.user) });
  response.cookies.set(AUTH_COOKIE_NAME, result.token, authCookieOptions);
  return response;
}
