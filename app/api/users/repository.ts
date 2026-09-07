import { prisma } from "@/src/lib/prisma";

export function findUserByEmail(email: string) {
  return prisma.user.findFirst({ where: { email, deletedAt: null } });
}

export function findUserByUsername(username: string) {
  return prisma.user.findFirst({ where: { username, deletedAt: null } });
}

export function findUserById(idUser: string) {
  return prisma.user.findFirst({ where: { idUser, deletedAt: null } });
}

export function createUser(data: {
  username: string;
  email: string;
  passwordHash: string;
}) {
  return prisma.user.create({ data });
}
