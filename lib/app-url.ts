/** URL pública de la app (issuer OAuth / resource MCP). */
export function getAppUrl(): string {
  const url = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (!url) {
    throw new Error("Falta APP_URL en el entorno.");
  }
  return url;
}

export function getMcpResourceUrl(): string {
  return `${getAppUrl()}/api/mcp`;
}
