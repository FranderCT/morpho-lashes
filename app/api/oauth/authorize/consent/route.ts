import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { verifyJwt } from "@/lib/jwt";
import { issueAuthorizationCode } from "@/modules/mcp-oauth/service";

const consentSchema = z.object({
  client_id: z.string().min(1),
  redirect_uri: z.string().url(),
  state: z.string().optional(),
  code_challenge: z.string().optional(),
  code_challenge_method: z.enum(["S256", "plain"]).optional(),
  decision: z.enum(["approve", "deny"]),
});

export async function POST(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifyJwt(token) : null;
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = consentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const {
    client_id,
    redirect_uri,
    state,
    code_challenge,
    code_challenge_method,
    decision,
  } = parsed.data;

  const redirectUrl = new URL(redirect_uri);

  if (decision === "deny") {
    redirectUrl.searchParams.set("error", "access_denied");
    if (state) redirectUrl.searchParams.set("state", state);
    return NextResponse.json({ redirectTo: redirectUrl.toString() });
  }

  const result = await issueAuthorizationCode({
    clientId: client_id,
    idUser: session.idUser,
    role: session.role,
    redirectUri: redirect_uri,
    codeChallenge: code_challenge ?? null,
    codeChallengeMethod: code_challenge_method ?? null,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  redirectUrl.searchParams.set("code", result.code);
  if (state) redirectUrl.searchParams.set("state", state);

  return NextResponse.json({ redirectTo: redirectUrl.toString() });
}
