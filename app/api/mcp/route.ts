import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { getAppUrl, getMcpResourceUrl } from "@/lib/app-url";
import { verifyMcpAccessToken } from "@/lib/mcp-jwt";
import {
  actorFromAuthInfo,
  runWithMcpActor,
} from "@/modules/mcp/auth-context";
import { registerMorphoTools } from "@/modules/mcp/tools";

export const maxDuration = 60;

const mcpHandler = createMcpHandler(
  (server) => {
    registerMorphoTools(server);
  },
  {
    serverInfo: {
      name: "morpho-lashes",
      version: "0.1.0",
    },
  }
);

async function verifyToken(
  _req: Request,
  bearerToken?: string
): Promise<AuthInfo | undefined> {
  if (!bearerToken) return undefined;

  const payload = await verifyMcpAccessToken(bearerToken);
  if (!payload) return undefined;

  return {
    token: bearerToken,
    clientId: payload.clientId,
    scopes: payload.scopes,
    expiresAt: payload.expiresAt,
    resource: new URL(getMcpResourceUrl()),
    extra: {
      idUser: payload.idUser,
      role: payload.role,
    },
  };
}

const authenticatedHandler = withMcpAuth(
  async (req) => {
    const actor = req.auth ? actorFromAuthInfo(req.auth) : null;
    if (!actor) {
      return new Response(JSON.stringify({ error: "UNAUTHORIZED" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    return runWithMcpActor(actor, () => mcpHandler(req));
  },
  verifyToken,
  {
    required: true,
    requiredScopes: ["morpho:client"],
    resourceMetadataPath: "/.well-known/oauth-protected-resource",
  }
);

async function handle(req: Request) {
  try {
    getAppUrl();
  } catch {
    return Response.json(
      { error: "APP_URL_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  return authenticatedHandler(req);
}

export { handle as GET, handle as POST, handle as DELETE };
