import { NextRequest, NextResponse } from "next/server";
import { setServiceImage, toPublicService } from "@/app/api/services/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ idService: string }> }
) {
  if (!request.headers.get("x-user-id")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("image");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { idService } = await params;
  const result = await setServiceImage(idService, file);

  if ("error" in result) {
    const status = result.error === "NOT_FOUND" ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ service: toPublicService(result.service) });
}
