import { SignJWT, jwtVerify } from "jose";
import { ROLES, type Role } from "@/lib/roles";
import { MCP_SCOPES, type McpScope } from "@/lib/mcp-scopes";

const ACCESS_TOKEN_TTL = "1h";
const MCP_AUDIENCE = "morpho-mcp";

export type McpAccessPayload = {
  idUser: string;
  role: Role;
  clientId: string;
  scopes: McpScope[];
};

function getSecret() {
  const secret = process.env.MCP_JWT_SECRET?.trim() || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Falta MCP_JWT_SECRET o JWT_SECRET en el entorno.");
  }
  return new TextEncoder().encode(secret);
}

export async function signMcpAccessToken(
  payload: McpAccessPayload
): Promise<{ token: string; expiresIn: number }> {
  const expiresIn = 60 * 60;
  const token = await new SignJWT({
    idUser: payload.idUser,
    role: payload.role,
    clientId: payload.clientId,
    scopes: payload.scopes,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.idUser)
    .setAudience(MCP_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(getSecret());

  return { token, expiresIn };
}

export async function verifyMcpAccessToken(
  token: string
): Promise<(McpAccessPayload & { expiresAt?: number }) | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      audience: MCP_AUDIENCE,
    });

    const role = payload.role as Role;
    const clientId = payload.clientId;
    const idUser = payload.idUser ?? payload.sub;
    const scopes = payload.scopes;

    if (
      typeof idUser !== "string" ||
      typeof clientId !== "string" ||
      !ROLES.includes(role) ||
      !Array.isArray(scopes) ||
      !scopes.every((scope) => MCP_SCOPES.includes(scope as McpScope))
    ) {
      return null;
    }

    return {
      idUser,
      role,
      clientId,
      scopes: scopes as McpScope[],
      expiresAt:
        typeof payload.exp === "number" ? payload.exp : undefined,
    };
  } catch {
    return null;
  }
}
