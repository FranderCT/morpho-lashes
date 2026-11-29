import { z } from "zod";
import { ROLES } from "@/lib/roles";

const usernameSchema = z.string().trim().min(3).max(32);
const emailSchema = z.email().trim().toLowerCase();
const passwordSchema = z.string().min(8).max(72);
const roleSchema = z.enum(ROLES);

/** Registro público: siempre crea una clienta. */
export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

/**
 * Alta desde el dashboard (solo super admin). La contraseña es opcional:
 * sin contraseña, la persona entra con "Continuar con Google" usando ese correo.
 */
export const createUserSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema.optional(),
  role: roleSchema,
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
    role: roleSchema.optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "Debes enviar al menos un campo.",
  });

/** Sin `idUser` se envía a todas las clientas pendientes. */
export const welcomeEmailSchema = z.object({ idUser: z.uuid().optional() });

export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
