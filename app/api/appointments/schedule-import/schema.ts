import { z } from "zod";

export const scheduleImportSchema = z.object({
  imageDataUrl: z
    .string()
    .regex(/^data:image\/(png|jpe?g|gif|webp);base64,/, "Formato de imagen inválido"),
});

export type ScheduleImportInput = z.infer<typeof scheduleImportSchema>;
