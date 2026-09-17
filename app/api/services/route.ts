import { NextRequest, NextResponse } from "next/server";
import { createServiceSchema } from "@/app/api/services/schema";
import {
  createServiceType,
  getServices,
  toPublicService,
} from "@/app/api/services/service";

function isAuthenticated(request: NextRequest) {
  return Boolean(request.headers.get("x-user-id"));
}

export async function GET(request: NextRequest) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const services = await getServices();
  return NextResponse.json({ services });
}

export async function POST(request: NextRequest) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createServiceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await createServiceType(parsed.data);
  return NextResponse.json(
    { service: toPublicService(result.service) },
    { status: 201 }
  );
}
