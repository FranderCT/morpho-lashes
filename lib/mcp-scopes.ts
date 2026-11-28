import { canManageUsers, isStaff, type Role } from "@/lib/roles";

export const MCP_SCOPES = [
  "morpho:client",
  "morpho:staff",
  "morpho:admin",
] as const;

export type McpScope = (typeof MCP_SCOPES)[number];

/** Scopes concedidos según el role Morpho del usuario. */
export function scopesForRole(role: Role): McpScope[] {
  const scopes: McpScope[] = ["morpho:client"];
  if (isStaff(role)) scopes.push("morpho:staff");
  if (canManageUsers(role)) scopes.push("morpho:admin");
  return scopes;
}

export function hasScope(scopes: readonly string[], required: McpScope): boolean {
  return scopes.includes(required);
}
