import { after } from "next/server";
import { discountCentsFor, discountPercentFor } from "@/modules/billing/loyalty";
import { sendLoyaltyEmail, sendThankYouEmail } from "@/modules/mail/service";
import {
  claimLoyaltyNotice,
  clearLoyaltyNotice,
  countPaidServices,
  createInvoice,
  findCustomerById,
  findInvoiceById,
  findServicesForInvoice,
  getStudioSettings,
  listCustomersWithInvoices,
  markInvoiceVoided,
} from "./repository";
import type { CreateInvoiceInput } from "./schema";

export async function getBillingCustomers() {
  const customers = await listCustomersWithInvoices();
  return customers.map(({ invoices, ...customer }) => ({
    ...customer,
    paidServices: invoices.reduce((total, invoice) => total + invoice._count.items, 0),
  }));
}

export async function registerInvoice(input: CreateInvoiceInput, createdById: string) {
  const customer = input.idCustomer ? await findCustomerById(input.idCustomer) : null;
  if (input.idCustomer && !customer) {
    return { error: "CUSTOMER_NOT_FOUND" as const };
  }

  const serviceIds = [...new Set(input.serviceIds)];
  const services = await findServicesForInvoice(serviceIds);
  if (services.length !== serviceIds.length) {
    return { error: "SERVICE_UNAVAILABLE" as const };
  }

  // Los precios y el descuento salen siempre de la base, nunca del navegador.
  const settings = await getStudioSettings();
  const paidBefore = customer ? await countPaidServices(customer.idUser) : 0;
  const discountPercent = customer ? discountPercentFor(paidBefore, settings) : 0;
  const subtotalCents = services.reduce((total, service) => total + service.priceCents, 0);
  const discountCents = discountCentsFor(subtotalCents, discountPercent);
  const totalCents = subtotalCents - discountCents;

  if (totalCents !== input.expectedTotalCents) {
    return { error: "TOTAL_CHANGED" as const };
  }

  const invoice = await createInvoice({
    idCustomer: customer?.idUser ?? null,
    customerName: customer ? (customer.fullName ?? customer.username) : input.customerName,
    subtotalCents,
    discountPercent,
    discountCents,
    totalCents,
    paymentMethod: input.paymentMethod,
    notes: input.notes,
    createdById,
    items: {
      create: services.map((service) => ({
        idService: service.idService,
        serviceName: service.name,
        priceCents: service.priceCents,
      })),
    },
  });

  // Agradecimiento por la visita (solo clientas registradas: son las que tienen correo).
  if (customer) {
    after(() => sendThankYouEmail(customer));
  }

  // Aviso de fidelidad: una sola vez, cuando la clienta alcanza la meta.
  let loyaltyUnlocked = false;
  if (
    customer &&
    settings.loyaltyDiscountPercent > 0 &&
    paidBefore + services.length >= settings.loyaltyThreshold &&
    (await claimLoyaltyNotice(customer.idUser))
  ) {
    loyaltyUnlocked = true;
    after(async () => {
      const sent = await sendLoyaltyEmail(customer, settings.loyaltyDiscountPercent);
      // Si no salió, se libera la marca para reintentar con la próxima factura.
      if (!sent) await clearLoyaltyNotice(customer.idUser);
    });
  }

  return {
    invoice,
    loyalty: loyaltyUnlocked ? { discountPercent: settings.loyaltyDiscountPercent } : null,
  };
}

export async function voidInvoice(idInvoice: string) {
  const invoice = await findInvoiceById(idInvoice);
  if (!invoice) return { error: "NOT_FOUND" as const };
  if (!(await markInvoiceVoided(idInvoice))) return { error: "ALREADY_VOIDED" as const };

  // Si al anular vuelve a quedar bajo la meta, se le podrá avisar de nuevo cuando la alcance.
  if (invoice.idCustomer) {
    const [paid, settings] = await Promise.all([
      countPaidServices(invoice.idCustomer),
      getStudioSettings(),
    ]);
    if (paid < settings.loyaltyThreshold) await clearLoyaltyNotice(invoice.idCustomer);
  }

  return { ok: true as const };
}
