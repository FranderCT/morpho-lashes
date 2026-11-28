import { createRemoteJWKSet, jwtVerify } from "jose";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs")
);

export const OAUTH_STATE_COOKIE = "google_oauth_state";

export type GoogleProfile = {
  googleId: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
};

function getConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = process.env.APP_URL;
  if (!clientId || !clientSecret || !appUrl) {
    throw new Error(
      "Faltan GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET o APP_URL en el entorno."
    );
  }
  return {
    clientId,
    clientSecret,
    redirectUri: new URL("/api/auth/google/callback", appUrl).toString(),
  };
}

export function buildGoogleAuthUrl(state: string): string {
  const { clientId, redirectUri } = getConfig();
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function exchangeCodeForProfile(
  code: string
): Promise<GoogleProfile> {
  const { clientId, clientSecret, redirectUri } = getConfig();

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    throw new Error(`GOOGLE_TOKEN_EXCHANGE_FAILED (${response.status})`);
  }

  const { id_token: idToken } = (await response.json()) as {
    id_token?: string;
  };
  if (!idToken) throw new Error("GOOGLE_MISSING_ID_TOKEN");

  const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: clientId,
  });

  if (!payload.sub || typeof payload.email !== "string") {
    throw new Error("GOOGLE_INVALID_PROFILE");
  }
  if (payload.email_verified !== true) {
    throw new Error("GOOGLE_EMAIL_NOT_VERIFIED");
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    fullName: typeof payload.name === "string" ? payload.name : null,
    avatarUrl: typeof payload.picture === "string" ? payload.picture : null,
  };
}

/** Solo permite rutas internas para evitar open redirects. */
export function sanitizeReturnTo(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}
