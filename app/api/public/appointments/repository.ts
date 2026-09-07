import { prisma } from "@/lib/prisma";

export function listAvailableSlots() {
  return prisma.appointmentSlot.findMany({
    where: { status: "AVAILABLE", startAt: { gte: new Date() } },
    orderBy: { startAt: "asc" },
    select: { idSlot: true, startAt: true },
  });
}

export async function bookSlot(
  idSlot: string,
  customerName: string,
  customerPhone: string
) {
  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, status: "AVAILABLE" },
    data: { status: "BOOKED", customerName, customerPhone },
  });
  return result.count > 0;
}
