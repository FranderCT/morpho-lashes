import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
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

  const result = await prisma.appointmentSlot.createMany({
    data: parsed.data.startAts.map((startAt) => ({ startAt: new Date(startAt) })),
  });

  return NextResponse.json({ created: result.count }, { status: 201 });
}
