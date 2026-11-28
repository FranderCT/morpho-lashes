import { z } from "zod";

const nameSchema = z.string().trim().min(2).max(80);
const descriptionSchema = z.string().trim().min(2).max(500);
const categorySchema = z.string().trim().min(2).max(40);
const priceCentsSchema = z.number().int().min(0).max(10_000_000);
const durationMinutesSchema = z.number().int().min(1).max(24 * 60);

export const createServiceSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  category: categorySchema.optional(),
  priceCents: priceCentsSchema,
  durationMinutes: durationMinutesSchema,
  isActive: z.boolean().optional(),
});

export const updateServiceSchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema.optional(),
    category: categorySchema.optional(),
    priceCents: priceCentsSchema.optional(),
    durationMinutes: durationMinutesSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "Debes enviar al menos un campo.",
  });

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
