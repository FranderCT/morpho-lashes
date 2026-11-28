import { prisma } from "@/lib/prisma";
import { findActiveServiceById } from "@/app/api/services/repository";
import type { BookSlotInput } from "./schema";

export function listAvailableSlots() {
  return prisma.appointmentSlot.findMany({
    where: { status: "AVAILABLE", startAt: { gte: new Date() } },
    orderBy: { startAt: "asc" },
    select: { idSlot: true, startAt: true },
  });
}

export function listSlotsForCustomer(idCustomer: string) {
  return prisma.appointmentSlot.findMany({
    where: {
      idCustomer,
      status: { in: ["BOOKED", "CONFIRMED"] },
      startAt: { gte: new Date() },
    },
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

export async function bookSlot(
  idSlot: string,
  customer: { idUser: string; email: string },
  input: BookSlotInput
) {
  if (input.idService && !(await findActiveServiceById(input.idService))) {
    return { error: "SERVICE_UNAVAILABLE" as const };
  }

  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, status: "AVAILABLE" },
    data: {
      status: "BOOKED",
      customerName: input.customerName,
      customerEmail: customer.email,
      customerPhone: input.customerPhone,
      idService: input.idService ?? null,
      notes: input.notes || null,
      idCustomer: customer.idUser,
    },
  });

  if (result.count === 0) {
    return { error: "SLOT_UNAVAILABLE" as const };
  }

  return { ok: true as const };
}
