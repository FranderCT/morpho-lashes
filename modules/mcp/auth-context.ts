import { AsyncLocalStorage } from "node:async_hooks";
import type { AuthInfo } from "@modelcontextprotocol/server";
import type { Role } from "@/lib/roles";
import type { McpScope } from "@/lib/mcp-scopes";

export type McpActor = {
  idUser: string;
  role: Role;
  scopes: McpScope[];
  clientId: string;
  auth: AuthInfo;
};

const store = new AsyncLocalStorage<McpActor>();

export function runWithMcpActor<T>(actor: McpActor, fn: () => T): T {
  return store.run(actor, fn);
}

export function getMcpActor(): McpActor {
  const actor = store.getStore();
  if (!actor) {
    throw new Error("MCP actor missing");
  }
  return actor;
}

export function actorFromAuthInfo(auth: AuthInfo): McpActor | null {
  const idUser = auth.extra?.idUser;
  const role = auth.extra?.role;
  if (typeof idUser !== "string" || typeof role !== "string") return null;
  return {
    idUser,
    role: role as Role,
    scopes: auth.scopes as McpScope[],
    clientId: auth.clientId,
    auth,
  };
}
