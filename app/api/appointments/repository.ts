import { prisma } from "@/lib/prisma";

export function listSlots() {
  return prisma.appointmentSlot.findMany({ orderBy: { startAt: "asc" } });
}

export function createSlot(startAt: Date) {
  return prisma.appointmentSlot.create({ data: { startAt } });
}

export function deleteSlot(idSlot: string) {
  return prisma.appointmentSlot.delete({ where: { idSlot } });
}
