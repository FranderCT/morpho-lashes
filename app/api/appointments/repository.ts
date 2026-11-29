import { prisma } from "@/lib/prisma";
import { notifyAppointmentsChanged } from "@/modules/appointments/notify";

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

export async function createSlot(startAt: Date) {
  const slot = await prisma.appointmentSlot.create({ data: { startAt } });
  notifyAppointmentsChanged();
  return slot;
}

/** Crea horarios en lote omitiendo duplicados (misma marca de tiempo). */
export async function bulkCreateSlots(startAts: Date[]) {
  const requested = [
    ...new Set(startAts.map((startAt) => startAt.getTime())),
  ].map((time) => new Date(time));

  const existing = await prisma.appointmentSlot.findMany({
    where: { startAt: { in: requested } },
    select: { startAt: true },
  });
  const taken = new Set(existing.map((slot) => slot.startAt.getTime()));
  const toCreate = requested.filter((date) => !taken.has(date.getTime()));

  const result = toCreate.length
    ? await prisma.appointmentSlot.createMany({
        data: toCreate.map((startAt) => ({ startAt })),
      })
    : { count: 0 };

  if (result.count) notifyAppointmentsChanged();

  return {
    created: result.count,
    skipped: startAts.length - result.count,
  };
}

export async function deleteSlot(idSlot: string) {
  const slot = await prisma.appointmentSlot.delete({ where: { idSlot } });
  notifyAppointmentsChanged();
  return slot;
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
      notes: null,
      heldById: null,
      holdExpiresAt: null,
    },
  });
  if (result.count) notifyAppointmentsChanged();
  return result.count > 0;
}

/** Marca una reserva como confirmada. */
export async function confirmSlot(idSlot: string) {
  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, status: "BOOKED" },
    data: { status: "CONFIRMED" },
  });
  if (result.count) notifyAppointmentsChanged();
  return result.count > 0;
}
