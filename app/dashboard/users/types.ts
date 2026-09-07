export type User = {
  idUser: string;
  username: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type UserFormValues = {
  username: string;
  email: string;
  password: string;
};

export const errorMessages: Record<string, string> = {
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
