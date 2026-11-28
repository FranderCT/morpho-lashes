import { z } from "zod";
import { isValidPhoneNumber } from "react-phone-number-input";

/** El correo sale de la sesión (cuenta de Google), no del formulario. */
export const bookSlotSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z
    .string()
    .min(8)
    .max(20)
    .refine((value) => isValidPhoneNumber(value), {
      message: "Número de teléfono inválido",
    }),
  idService: z.uuid(),
});

export type BookSlotInput = z.infer<typeof bookSlotSchema>;
