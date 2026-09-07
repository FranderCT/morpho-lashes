import { z } from "zod";

export const bookSlotSchema = z.object({
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(6).max(20),
});

export type BookSlotInput = z.infer<typeof bookSlotSchema>;
