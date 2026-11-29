import type { Role } from "@/lib/roles";

export type User = {
  idUser: string;
  username: string;
  email: string;
  role: Role;
  fullName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  googleId: string | null;
  hasPassword: boolean;
  welcomeEmailSentAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

/** La bienvenida es solo para clientas. */
export const isWelcomePending = (user: User) => user.role === "CLIENT" && !user.welcomeEmailSentAt;

export const errorMessages: Record<string, string> = {
  CANNOT_DEMOTE_SELF: "No puedes quitarte el rol de super admin a ti mismo.",
  FORBIDDEN: "No tienes permiso para administrar usuarios.",
  CANNOT_DELETE_SELF: "No puedes eliminar el usuario con el que tienes la sesión activa.",
  EMAIL_OR_USERNAME_TAKEN: "El correo o el nombre de usuario ya está en uso.",
  INVALID_INPUT: "Revisa los datos ingresados e inténtalo de nuevo.",
  NOT_FOUND: "El usuario ya no existe o fue eliminado.",
  UNAUTHORIZED: "Tu sesión expiró. Vuelve a iniciar sesión.",
};

export async function readUserResponse<T>(
  response: Response,
  fallbackMessage: string
): Promise<T> {
  const body = (await response.json().catch(() => null)) as
    | ({ error?: string } & T)
    | null;

  if (!response.ok) {
    throw new Error(
      (body?.error && errorMessages[body.error]) ?? fallbackMessage
    );
  }

  return body as T;
}

export async function fetchUsers(): Promise<User[]> {
  const response = await fetch("/api/users");
  const data = await readUserResponse<{ users: User[] }>(
    response,
    "No se pudieron cargar los usuarios."
  );
  return data.users;
}
