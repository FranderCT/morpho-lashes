/** Deep link oficial: abre el diálogo “Add custom connector” con nombre y URL prefills. */
export function buildClaudeConnectUrl(mcpUrl: string, connectorName = "Morpho Lash") {
  const params = new URLSearchParams({
    modal: "add-custom-connector",
    connectorName,
    connectorUrl: mcpUrl,
  });
  return `https://claude.ai/customize/connectors?${params.toString()}`;
}
