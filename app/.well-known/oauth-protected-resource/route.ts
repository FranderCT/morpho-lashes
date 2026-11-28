import {
  metadataCorsOptionsRequestHandler,
  protectedResourceHandler,
} from "mcp-handler";
import { getAppUrl, getMcpResourceUrl } from "@/lib/app-url";
import { MCP_SCOPES } from "@/lib/mcp-scopes";

const corsHandler = metadataCorsOptionsRequestHandler();

export async function GET(request: Request) {
  const handler = protectedResourceHandler({
    authServerUrls: [getAppUrl()],
    resourceUrl: getMcpResourceUrl(),
  });

  const response = handler(request);
  const body = await response.json();

  return Response.json(
    {
      ...body,
      scopes_supported: [...MCP_SCOPES],
      bearer_methods_supported: ["header"],
    },
    {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export { corsHandler as OPTIONS };
