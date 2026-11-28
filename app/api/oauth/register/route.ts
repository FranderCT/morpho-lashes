import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { registerDynamicClient } from "@/modules/mcp-oauth/service";

const registerSchema = z.object({
  redirect_uris: z.array(z.string().url()).min(1),
  client_name: z.string().trim().max(120).optional(),
  token_endpoint_auth_method: z
    .enum(["none", "client_secret_post", "client_secret_basic"])
    .optional(),
  grant_types: z.array(z.string()).optional(),
  response_types: z.array(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_client_metadata",
        error_description: "redirect_uris is required",
      },
      { status: 400 }
    );
  }

  const result = await registerDynamicClient(parsed.data);
  if ("error" in result) {
    return NextResponse.json(
      { error: "invalid_client_metadata" },
      { status: 400 }
    );
  }

  return NextResponse.json(result, { status: 201 });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
