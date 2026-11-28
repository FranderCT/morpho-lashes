import { NextRequest, NextResponse } from "next/server";
import { bulkCreateSlots } from "@/app/api/appointments/repository";
import { bulkCreateSlotsSchema } from "@/app/api/appointments/bulk/schema";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = bulkCreateSlotsSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await bulkCreateSlots(
    parsed.data.startAts.map((startAt) => new Date(startAt))
  );

  return NextResponse.json(result, { status: 201 });
}
