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
