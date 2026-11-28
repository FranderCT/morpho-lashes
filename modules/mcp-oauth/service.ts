import bcrypt from "bcryptjs";
import { getUserById } from "@/app/api/users/service";
import { signMcpAccessToken } from "@/lib/mcp-jwt";
import { scopesForRole, type McpScope } from "@/lib/mcp-scopes";
import type { Role } from "@/lib/roles";
import { verifyPkce } from "@/modules/mcp-oauth/pkce";
import {
  createAuthCode,
  createOAuthClient,
  createRefreshToken,
  findAuthCode,
  findOAuthClient,
  findRefreshToken,
  generateOpaqueToken,
  hashToken,
  markAuthCodeUsed,
  revokeRefreshToken,
} from "@/modules/mcp-oauth/repository";

const SALT_ROUNDS = 10;
const AUTH_CODE_TTL_MS = 10 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type RegisterClientInput = {
  redirect_uris: string[];
  client_name?: string;
  token_endpoint_auth_method?: string;
  grant_types?: string[];
  response_types?: string[];
};

export async function registerDynamicClient(input: RegisterClientInput) {
  const redirectUris = input.redirect_uris.filter(
    (uri) => typeof uri === "string" && uri.length > 0
  );
  if (redirectUris.length === 0) {
    return { error: "INVALID_REDIRECT_URIS" as const };
  }

  const authMethod = input.token_endpoint_auth_method ?? "none";
  const grantTypes = input.grant_types?.length
    ? input.grant_types
    : ["authorization_code", "refresh_token"];

  const clientId = `mcp_${generateOpaqueToken(18)}`;
  let clientSecret: string | undefined;
  let clientSecretHash: string | null = null;

  if (authMethod !== "none") {
    clientSecret = generateOpaqueToken(32);
    clientSecretHash = await bcrypt.hash(clientSecret, SALT_ROUNDS);
  }

  await createOAuthClient({
    clientId,
    clientSecretHash,
    clientName: input.client_name ?? null,
    redirectUris,
    grantTypes,
    tokenEndpointAuthMethod: authMethod,
  });

  return {
    client_id: clientId,
    client_secret: clientSecret,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: input.client_name,
    redirect_uris: redirectUris,
    grant_types: grantTypes,
    token_endpoint_auth_method: authMethod,
    response_types: input.response_types ?? ["code"],
  };
}

export async function issueAuthorizationCode(input: {
  clientId: string;
  idUser: string;
  role: Role;
  redirectUri: string;
  codeChallenge: string | null;
  codeChallengeMethod: string | null;
}) {
  const client = await findOAuthClient(input.clientId);
  if (!client) return { error: "INVALID_CLIENT" as const };
  if (!client.redirectUris.includes(input.redirectUri)) {
    return { error: "INVALID_REDIRECT_URI" as const };
  }

  const scopes = scopesForRole(input.role);
  const code = generateOpaqueToken(32);

  await createAuthCode({
    code,
    clientId: input.clientId,
    idUser: input.idUser,
    redirectUri: input.redirectUri,
    codeChallenge: input.codeChallenge,
    codeChallengeMethod: input.codeChallengeMethod,
    scopes,
    expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
  });

  return { code, scopes };
}

async function issueTokenPair(input: {
  clientId: string;
  idUser: string;
  role: Role;
  scopes: McpScope[];
}) {
  const { token: accessToken, expiresIn } = await signMcpAccessToken({
    idUser: input.idUser,
    role: input.role,
    clientId: input.clientId,
    scopes: input.scopes,
  });

  const refreshToken = generateOpaqueToken(40);
  await createRefreshToken({
    tokenHash: hashToken(refreshToken),
    clientId: input.clientId,
    idUser: input.idUser,
    scopes: input.scopes,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  return {
    access_token: accessToken,
    token_type: "Bearer" as const,
    expires_in: expiresIn,
    refresh_token: refreshToken,
    scope: input.scopes.join(" "),
  };
}

export async function exchangeAuthorizationCode(input: {
  code: string;
  clientId: string;
  clientSecret?: string | null;
  redirectUri: string;
  codeVerifier?: string | null;
}) {
  const record = await findAuthCode(input.code);
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return { error: "INVALID_GRANT" as const };
  }
  if (record.clientId !== input.clientId) {
    return { error: "INVALID_GRANT" as const };
  }
  if (record.redirectUri !== input.redirectUri) {
    return { error: "INVALID_GRANT" as const };
  }

  const client = record.client;
  if (client.tokenEndpointAuthMethod !== "none") {
    if (
      !input.clientSecret ||
      !client.clientSecretHash ||
      !(await bcrypt.compare(input.clientSecret, client.clientSecretHash))
    ) {
      return { error: "INVALID_CLIENT" as const };
    }
  }

  if (record.codeChallenge) {
    if (
      !input.codeVerifier ||
      !verifyPkce(
        input.codeVerifier,
        record.codeChallenge,
        record.codeChallengeMethod
      )
    ) {
      return { error: "INVALID_GRANT" as const };
    }
  }

  const user = await getUserById(record.idUser);
  if (!user) return { error: "INVALID_GRANT" as const };

  await markAuthCodeUsed(record.id);

  const scopes = (record.scopes.length
    ? record.scopes
    : scopesForRole(user.role)) as McpScope[];

  return issueTokenPair({
    clientId: input.clientId,
    idUser: user.idUser,
    role: user.role,
    scopes,
  });
}

export async function exchangeRefreshToken(input: {
  refreshToken: string;
  clientId: string;
  clientSecret?: string | null;
}) {
  const record = await findRefreshToken(hashToken(input.refreshToken));
  if (
    !record ||
    record.revokedAt ||
    record.expiresAt.getTime() < Date.now() ||
    record.clientId !== input.clientId
  ) {
    return { error: "INVALID_GRANT" as const };
  }

  const client = record.client;
  if (client.tokenEndpointAuthMethod !== "none") {
    if (
      !input.clientSecret ||
      !client.clientSecretHash ||
      !(await bcrypt.compare(input.clientSecret, client.clientSecretHash))
    ) {
      return { error: "INVALID_CLIENT" as const };
    }
  }

  const user = await getUserById(record.idUser);
  if (!user) return { error: "INVALID_GRANT" as const };

  await revokeRefreshToken(record.id);

  const scopes = scopesForRole(user.role);
  return issueTokenPair({
    clientId: input.clientId,
    idUser: user.idUser,
    role: user.role,
    scopes,
  });
}

export async function getClientForAuthorize(clientId: string, redirectUri: string) {
  const client = await findOAuthClient(clientId);
  if (!client) return { error: "INVALID_CLIENT" as const };
  if (!client.redirectUris.includes(redirectUri)) {
    return { error: "INVALID_REDIRECT_URI" as const };
  }
  return { client };
}
