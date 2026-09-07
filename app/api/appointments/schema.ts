import { z } from "zod";

export const createSlotSchema = z.object({
  startAt: z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Fecha/hora inválida",
  }),
});

export type CreateSlotInput = z.infer<typeof createSlotSchema>;
