import { z } from "zod";

export const scheduleImportSchema = z.object({
  imageDataUrl: z
    .string()
    .regex(/^data:image\/(png|jpe?g|gif|webp);base64,/, "Formato de imagen inválido")
    // ~15 MB en base64; el cliente ya reduce la foto antes de enviarla.
    .max(20_000_000, "La imagen es demasiado grande"),
});

export type ScheduleImportInput = z.infer<typeof scheduleImportSchema>;
