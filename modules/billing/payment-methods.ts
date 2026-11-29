export const PAYMENT_METHODS = ["CASH", "SINPE", "CARD", "TRANSFER"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  CASH: "Efectivo",
  SINPE: "SINPE Móvil",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
};
