import { z } from "zod";
import { PAYMENT_METHODS } from "@/modules/billing/payment-methods";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null);

export const createInvoiceSchema = z.object({
  /** Null = cobro sin clienta registrada. */
  idCustomer: z.uuid().nullable(),
  /** Solo se usa sin clienta registrada. */
  customerName: optionalText(80),
  serviceIds: z.array(z.uuid()).min(1).max(20),
  paymentMethod: z.enum(PAYMENT_METHODS),
  notes: optionalText(500),
  /** Total que vio quien cobra; si ya no coincide, no se guarda. */
  expectedTotalCents: z.int().min(0),
});

export const loyaltySettingsSchema = z.object({
  loyaltyThreshold: z.int().min(1).max(100),
  loyaltyDiscountPercent: z.int().min(0).max(100),
});

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type LoyaltySettingsInput = z.infer<typeof loyaltySettingsSchema>;
