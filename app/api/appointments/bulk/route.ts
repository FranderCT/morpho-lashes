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

  // Sin duplicados: ni repetidos en la lista ni horarios que ya existen a esa misma hora.
  const requested = [...new Set(parsed.data.startAts.map((startAt) => new Date(startAt).getTime()))].map(
    (time) => new Date(time),
  );
  const existing = await prisma.appointmentSlot.findMany({
    where: { startAt: { in: requested } },
    select: { startAt: true },
  });
  const taken = new Set(existing.map((slot) => slot.startAt.getTime()));
  const toCreate = requested.filter((date) => !taken.has(date.getTime()));

  const result = toCreate.length
    ? await prisma.appointmentSlot.createMany({ data: toCreate.map((startAt) => ({ startAt })) })
    : { count: 0 };

  return NextResponse.json(
    { created: result.count, skipped: parsed.data.startAts.length - result.count },
    { status: 201 },
  );
}
