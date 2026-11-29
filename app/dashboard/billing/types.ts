import type { LoyaltySettings } from "@/modules/billing/loyalty";
import type { PaymentMethod } from "@/modules/billing/payment-methods";

export type Invoice = {
  idInvoice: string;
  number: number;
  idCustomer: string | null;
  customerName: string | null;
  subtotalCents: number;
  discountPercent: number;
  discountCents: number;
  totalCents: number;
  paymentMethod: PaymentMethod;
  notes: string | null;
  status: "PAID" | "VOIDED";
  createdAt: string;
  items: { idItem: string; serviceName: string; priceCents: number }[];
};

export type BillingCustomer = {
  idUser: string;
  username: string;
  fullName: string | null;
  email: string;
  phone: string | null;
  paidServices: number;
};

export const errorMessages: Record<string, string> = {
  ALREADY_VOIDED: "La factura ya estaba anulada.",
  CUSTOMER_NOT_FOUND: "La clienta ya no existe. Elige otra.",
  FORBIDDEN: "No tienes permiso para facturar.",
  INVALID_INPUT: "Revisa los datos ingresados e inténtalo de nuevo.",
  NOT_FOUND: "La factura no existe.",
  SERVICE_UNAVAILABLE: "Uno de los servicios ya no existe. Revisa la selección.",
  TOTAL_CHANGED: "Cambió un precio o el descuento. Revisa el total y registra de nuevo.",
  UNAUTHORIZED: "Tu sesión expiró. Vuelve a iniciar sesión.",
};

export async function billingRequest<T>(
  url: string,
  fallbackMessage: string,
  init?: { method: "POST" | "PUT" | "PATCH"; body?: unknown },
): Promise<T> {
  const response = await fetch(url, {
    method: init?.method,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const data = (await response.json().catch(() => null)) as ({ error?: string } & T) | null;
  if (!response.ok) {
    throw new Error((data?.error && errorMessages[data.error]) ?? fallbackMessage);
  }
  return data as T;
}

export const fetchInvoices = () =>
  billingRequest<{ invoices: Invoice[] }>("/api/billing/invoices", "No se pudieron cargar las facturas.").then(
    (data) => data.invoices,
  );

export const fetchBillingCustomers = () =>
  billingRequest<{ customers: BillingCustomer[] }>(
    "/api/billing/customers",
    "No se pudieron cargar las clientas.",
  ).then((data) => data.customers);

export const fetchLoyaltySettings = () =>
  billingRequest<{ settings: LoyaltySettings }>(
    "/api/billing/settings",
    "No se pudo cargar el descuento por fidelidad.",
  ).then((data) => data.settings);
