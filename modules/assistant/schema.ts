import { z } from "zod";

export const assistantMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4_000),
});

export const assistantChatSchema = z
  .object({
    messages: z.array(assistantMessageSchema).min(1).max(20),
  })
  .refine(
    ({ messages }) => messages.at(-1)?.role === "user",
    "El último mensaje debe pertenecer al usuario."
  )
  .refine(
    ({ messages }) =>
      messages.reduce((total, message) => total + message.content.length, 0) <=
      12_000,
    "La conversación excede el tamaño permitido."
  );

export type AssistantMessage = z.infer<typeof assistantMessageSchema>;
export type AssistantChatInput = z.infer<typeof assistantChatSchema>;
