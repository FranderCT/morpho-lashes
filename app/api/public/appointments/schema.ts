import { z } from "zod";
// libphonenumber-js y no react-phone-number-input: este último arrastra componentes de React y rompe el build en el servidor.
import { isValidPhoneNumber } from "libphonenumber-js";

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
  /** Opcional: viene de «Agendar este servicio»; sin él, el servicio se acuerda por WhatsApp. */
  idService: z.uuid().optional(),
  notes: z.string().trim().max(500).optional(),
});

export type BookSlotInput = z.infer<typeof bookSlotSchema>;
