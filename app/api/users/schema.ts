import { z } from "zod";

const usernameSchema = z.string().trim().min(3).max(32);
const emailSchema = z.email().trim().toLowerCase();
const passwordSchema = z.string().min(8).max(72);

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const updateUserSchema = z
  .object({
    username: usernameSchema.optional(),
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "Debes enviar al menos un campo.",
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
