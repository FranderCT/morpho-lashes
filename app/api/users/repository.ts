import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export function findUserByEmail(email: string) {
  return prisma.user.findFirst({ where: { email, deletedAt: null } });
}

export function findUserByUsername(username: string) {
  return prisma.user.findFirst({ where: { username, deletedAt: null } });
}

export function findUserById(idUser: string) {
  return prisma.user.findFirst({ where: { idUser, deletedAt: null } });
}

export function findAnyUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export function findAnyUserByUsername(username: string) {
  return prisma.user.findUnique({ where: { username } });
}

export function findAnyUserByGoogleId(googleId: string) {
  return prisma.user.findUnique({ where: { googleId } });
}

export function listUsers() {
  return prisma.user.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export function createUser(data: Prisma.UserCreateInput) {
  return prisma.user.create({ data });
}

export function updateUser(idUser: string, data: Prisma.UserUpdateInput) {
  return prisma.user.update({ where: { idUser }, data });
}

export function softDeleteUser(idUser: string) {
  return prisma.user.update({
    where: { idUser },
    data: { deletedAt: new Date() },
  });
}

/** Clientas activas a las que todavía no les ha llegado la bienvenida. */
const pendingWelcome = { role: "CLIENT", deletedAt: null, welcomeEmailSentAt: null } as const;

export function listPendingWelcome(take: number, idUser?: string) {
  return prisma.user.findMany({
    where: { ...pendingWelcome, idUser },
    orderBy: { createdAt: "asc" },
    take,
  });
}

export function countPendingWelcome() {
  return prisma.user.count({ where: pendingWelcome });
}

/** Marca la bienvenida como enviada; true solo para quien la marcó primero (evita correos repetidos). */
export async function claimWelcomeEmail(idUser: string) {
  const result = await prisma.user.updateMany({
    where: { idUser, welcomeEmailSentAt: null },
    data: { welcomeEmailSentAt: new Date() },
  });
  return result.count > 0;
}

export function releaseWelcomeEmail(idUser: string) {
  return prisma.user.updateMany({ where: { idUser }, data: { welcomeEmailSentAt: null } });
}

/** Equipo activo (super admin y admin): recibe los avisos del estudio. */
export function listStaff() {
  return prisma.user.findMany({
    where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, deletedAt: null },
    select: { email: true, fullName: true },
  });
}
