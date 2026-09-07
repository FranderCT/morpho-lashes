import { z } from "zod";

export const bulkCreateSlotsSchema = z.object({
  startAts: z
    .array(
      z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
        message: "Fecha/hora inválida",
      })
    )
    .min(1)
    .max(100),
});

export type BulkCreateSlotsInput = z.infer<typeof bulkCreateSlotsSchema>;
