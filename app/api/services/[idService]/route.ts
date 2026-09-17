import { NextRequest, NextResponse } from "next/server";
import { updateServiceSchema } from "@/app/api/services/schema";
import {
  deleteServiceType,
  toPublicService,
  updateServiceType,
} from "@/app/api/services/service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ idService: string }> }
) {
  if (!request.headers.get("x-user-id")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateServiceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { idService } = await params;
  const result = await updateServiceType(idService, parsed.data);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json({ service: toPublicService(result.service) });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ idService: string }> }
) {
  if (!request.headers.get("x-user-id")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const { idService } = await params;
  const result = await deleteServiceType(idService);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
