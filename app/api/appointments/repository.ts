import { prisma } from "@/lib/prisma";

export function listSlots() {
  return prisma.appointmentSlot.findMany({
    orderBy: { startAt: "asc" },
    include: {
      service: {
        select: {
          idService: true,
          name: true,
          priceCents: true,
          durationMinutes: true,
        },
      },
    },
  });
}

export function createSlot(startAt: Date) {
  return prisma.appointmentSlot.create({ data: { startAt } });
}

export function deleteSlot(idSlot: string) {
  return prisma.appointmentSlot.delete({ where: { idSlot } });
}

/** Cancels a booking and returns the slot to the public schedule. */
export async function releaseSlot(idSlot: string) {
  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, status: { in: ["BOOKED", "CONFIRMED"] } },
    data: {
      status: "AVAILABLE",
      customerName: null,
      customerEmail: null,
      customerPhone: null,
      idService: null,
    },
  });
  return result.count > 0;
}

/** Marca una reserva como confirmada. */
export async function confirmSlot(idSlot: string) {
  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, status: "BOOKED" },
    data: { status: "CONFIRMED" },
  });
  return result.count > 0;
}
