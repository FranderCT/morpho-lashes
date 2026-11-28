import { prisma } from "@/lib/prisma";
import type { CreateServiceInput, UpdateServiceInput } from "./schema";

export function listServices() {
  return prisma.serviceType.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });
}

export function listActiveServices() {
  return prisma.serviceType.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { name: "asc" },
    select: {
      idService: true,
      name: true,
      description: true,
      category: true,
      priceCents: true,
      durationMinutes: true,
      imageUrl: true,
    },
  });
}

export function findServiceById(idService: string) {
  return prisma.serviceType.findFirst({
    where: { idService, deletedAt: null },
  });
}

export function findActiveServiceById(idService: string) {
  return prisma.serviceType.findFirst({
    where: { idService, deletedAt: null, isActive: true },
  });
}

export function createService(data: CreateServiceInput) {
  return prisma.serviceType.create({
    data: {
      name: data.name,
      description: data.description,
      category: data.category,
      priceCents: data.priceCents,
      durationMinutes: data.durationMinutes,
      isActive: data.isActive ?? true,
    },
  });
}

export function updateService(idService: string, data: UpdateServiceInput) {
  return prisma.serviceType.update({
    where: { idService },
    data,
  });
}

export function updateServiceImage(idService: string, imageUrl: string | null) {
  return prisma.serviceType.update({
    where: { idService },
    data: { imageUrl },
  });
}

export async function softDeleteService(idService: string) {
  const result = await prisma.serviceType.updateMany({
    where: { idService, deletedAt: null },
    data: { deletedAt: new Date(), isActive: false },
  });
  return result.count > 0;
}
