import { NextRequest, NextResponse } from "next/server";
import {
  exchangeAuthorizationCode,
  exchangeRefreshToken,
} from "@/modules/mcp-oauth/service";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function oauthError(error: string, status = 400) {
  return NextResponse.json(
    { error },
    { status, headers: corsHeaders() }
  );
}

async function readTokenParams(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    return body ?? {};
  }

  const form = await request.formData().catch(() => null);
  if (!form) return {};
  const params: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") params[key] = value;
  }
  return params;
}

function clientFromBasicAuth(request: NextRequest): {
  clientId?: string;
  clientSecret?: string;
} {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Basic ")) return {};
  try {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const idx = decoded.indexOf(":");
    if (idx === -1) return {};
    return {
      clientId: decoded.slice(0, idx),
      clientSecret: decoded.slice(idx + 1),
    };
  } catch {
    return {};
  }
}

export async function POST(request: NextRequest) {
  const params = await readTokenParams(request);
  const basic = clientFromBasicAuth(request);

  const grantType =
    typeof params.grant_type === "string" ? params.grant_type : "";
  const clientId =
    (typeof params.client_id === "string" ? params.client_id : undefined) ??
    basic.clientId;
  const clientSecret =
    (typeof params.client_secret === "string"
      ? params.client_secret
      : undefined) ?? basic.clientSecret;

  if (!clientId) return oauthError("invalid_client", 401);

  if (grantType === "authorization_code") {
    const code = typeof params.code === "string" ? params.code : "";
    const redirectUri =
      typeof params.redirect_uri === "string" ? params.redirect_uri : "";
    const codeVerifier =
      typeof params.code_verifier === "string" ? params.code_verifier : null;

    if (!code || !redirectUri) return oauthError("invalid_request");

    const result = await exchangeAuthorizationCode({
      code,
      clientId,
      clientSecret,
      redirectUri,
      codeVerifier,
    });

    if ("error" in result) {
      return oauthError(
        result.error === "INVALID_CLIENT" ? "invalid_client" : "invalid_grant",
        result.error === "INVALID_CLIENT" ? 401 : 400
      );
    }

    return NextResponse.json(result, { headers: corsHeaders() });
  }

  if (grantType === "refresh_token") {
    const refreshToken =
      typeof params.refresh_token === "string" ? params.refresh_token : "";
    if (!refreshToken) return oauthError("invalid_request");

    const result = await exchangeRefreshToken({
      refreshToken,
      clientId,
      clientSecret,
    });

    if ("error" in result) {
      return oauthError(
        result.error === "INVALID_CLIENT" ? "invalid_client" : "invalid_grant",
        result.error === "INVALID_CLIENT" ? 401 : 400
      );
    }

    return NextResponse.json(result, { headers: corsHeaders() });
  }

  return oauthError("unsupported_grant_type");
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}
