import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { LoyaltySettingsInput } from "./schema";

const invoiceInclude = {
  items: { select: { idItem: true, serviceName: true, priceCents: true } },
} satisfies Prisma.InvoiceInclude;

export function listInvoices(take = 200) {
  return prisma.invoice.findMany({ orderBy: { number: "desc" }, take, include: invoiceInclude });
}

export function createInvoice(data: Prisma.InvoiceUncheckedCreateInput) {
  return prisma.invoice.create({ data, include: invoiceInclude });
}

export function findInvoiceById(idInvoice: string) {
  return prisma.invoice.findUnique({ where: { idInvoice } });
}

/** Anula una factura pagada. Devuelve false si no existía o ya estaba anulada. */
export async function markInvoiceVoided(idInvoice: string) {
  const result = await prisma.invoice.updateMany({
    where: { idInvoice, status: "PAID" },
    data: { status: "VOIDED", voidedAt: new Date() },
  });
  return result.count > 0;
}

/** Servicios pagados (no anulados) de una clienta. */
export function countPaidServices(idCustomer: string) {
  return prisma.invoiceItem.count({ where: { invoice: { idCustomer, status: "PAID" } } });
}

export function findCustomerById(idUser: string) {
  return prisma.user.findFirst({ where: { idUser, deletedAt: null, role: "CLIENT" } });
}

export function listCustomersWithInvoices() {
  return prisma.user.findMany({
    where: { deletedAt: null, role: "CLIENT" },
    orderBy: [{ fullName: "asc" }, { username: "asc" }],
    select: {
      idUser: true,
      username: true,
      fullName: true,
      email: true,
      phone: true,
      invoices: {
        where: { status: "PAID" },
        select: { _count: { select: { items: true } } },
      },
    },
  });
}

export function findServicesForInvoice(serviceIds: string[]) {
  return prisma.serviceType.findMany({
    where: { idService: { in: serviceIds }, deletedAt: null },
    select: { idService: true, name: true, priceCents: true },
  });
}

/** La fila se crea con los valores por defecto la primera vez que se pide. */
export function getStudioSettings() {
  return prisma.studioSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
}

export function saveStudioSettings(data: LoyaltySettingsInput) {
  return prisma.studioSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
}

/** Marca el aviso de fidelidad; true solo para quien la marcó primero (evita correos repetidos). */
export async function claimLoyaltyNotice(idUser: string) {
  const result = await prisma.user.updateMany({
    where: { idUser, loyaltyNotifiedAt: null },
    data: { loyaltyNotifiedAt: new Date() },
  });
  return result.count > 0;
}

export function clearLoyaltyNotice(idUser: string) {
  return prisma.user.updateMany({ where: { idUser }, data: { loyaltyNotifiedAt: null } });
}
