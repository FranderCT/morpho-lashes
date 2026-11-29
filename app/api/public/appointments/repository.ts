import { prisma } from "@/lib/prisma";
import { findActiveServiceById } from "@/app/api/services/repository";
import { SLOT_HOLD_MS } from "@/modules/appointments/hold";
import { sendBookingEmails } from "@/modules/appointments/booking-emails";
import { notifyAppointmentsChanged } from "@/modules/appointments/notify";
import type { BookSlotInput } from "./schema";

/** Sin apartado vigente de otra persona (el propio no estorba). */
function freeFor(idUser: string | undefined, now: Date) {
  return [
    { holdExpiresAt: null },
    { holdExpiresAt: { lte: now } },
    ...(idUser ? [{ heldById: idUser }] : []),
  ];
}

export function listAvailableSlots(idUser?: string) {
  const now = new Date();
  return prisma.appointmentSlot.findMany({
    where: { status: "AVAILABLE", startAt: { gte: now }, OR: freeFor(idUser, now) },
    orderBy: { startAt: "asc" },
    select: { idSlot: true, startAt: true },
  });
}

/** Milisegundos hasta que venza el próximo apartado ajeno (para volver a consultar justo entonces). */
export async function msUntilNextRelease(idUser?: string) {
  const now = new Date();
  const next = await prisma.appointmentSlot.findFirst({
    where: {
      status: "AVAILABLE",
      startAt: { gte: now },
      holdExpiresAt: { gt: now },
      ...(idUser ? { NOT: { heldById: idUser } } : {}),
    },
    orderBy: { holdExpiresAt: "asc" },
    select: { holdExpiresAt: true },
  });
  return next?.holdExpiresAt ? next.holdExpiresAt.getTime() - now.getTime() : null;
}

/**
 * Aparta un horario mientras la clienta lo confirma. Volver a entrar no reinicia el reloj,
 * y cada persona tiene un solo horario apartado a la vez.
 */
export async function holdSlot(idSlot: string, idUser: string) {
  const now = new Date();
  const current = await prisma.appointmentSlot.findFirst({
    where: { idSlot, status: "AVAILABLE", heldById: idUser, holdExpiresAt: { gt: now } },
    select: { holdExpiresAt: true },
  });
  if (current?.holdExpiresAt) {
    return { expiresInMs: current.holdExpiresAt.getTime() - now.getTime() };
  }

  // La condición va en la misma escritura: si dos personas llegan a la vez, solo una lo aparta.
  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, status: "AVAILABLE", startAt: { gte: now }, OR: freeFor(idUser, now) },
    data: { heldById: idUser, holdExpiresAt: new Date(now.getTime() + SLOT_HOLD_MS) },
  });
  if (result.count === 0) {
    return { error: "SLOT_UNAVAILABLE" as const };
  }

  await prisma.appointmentSlot.updateMany({
    where: { heldById: idUser, idSlot: { not: idSlot } },
    data: { heldById: null, holdExpiresAt: null },
  });
  notifyAppointmentsChanged();
  return { expiresInMs: SLOT_HOLD_MS };
}

export async function releaseHold(idSlot: string, idUser: string) {
  const result = await prisma.appointmentSlot.updateMany({
    where: { idSlot, heldById: idUser },
    data: { heldById: null, holdExpiresAt: null },
  });
  if (result.count) notifyAppointmentsChanged();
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
  input: BookSlotInput,
  /** La web exige que el apartado de 3 minutos siga vigente; Claude (MCP) reserva en un solo paso. */
  { requireHold = false } = {}
) {
  if (input.idService && !(await findActiveServiceById(input.idService))) {
    return { error: "SERVICE_UNAVAILABLE" as const };
  }

  const now = new Date();
  const result = await prisma.appointmentSlot.updateMany({
    where: {
      idSlot,
      status: "AVAILABLE",
      ...(requireHold
        ? { heldById: customer.idUser, holdExpiresAt: { gt: now } }
        : { OR: freeFor(customer.idUser, now) }),
    },
    data: {
      status: "BOOKED",
      heldById: null,
      holdExpiresAt: null,
      customerName: input.customerName,
      customerEmail: customer.email,
      customerPhone: input.customerPhone,
      idService: input.idService ?? null,
      notes: input.notes || null,
      idCustomer: customer.idUser,
    },
  });

  if (result.count === 0) {
    const stillFree =
      requireHold &&
      (await prisma.appointmentSlot.count({
        where: { idSlot, status: "AVAILABLE", OR: freeFor(customer.idUser, now) },
      }));
    return { error: stillFree ? ("HOLD_EXPIRED" as const) : ("SLOT_UNAVAILABLE" as const) };
  }

  notifyAppointmentsChanged();
  sendBookingEmails(idSlot);
  return { ok: true as const };
}
