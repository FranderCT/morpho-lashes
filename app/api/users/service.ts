import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { after } from "next/server";
import { signJwt } from "@/lib/jwt";
import type { GoogleProfile } from "@/lib/google-oauth";
import { sendWelcomeEmail } from "@/modules/mail/service";
import {
  createUser,
  findAnyUserByEmail,
  findAnyUserByGoogleId,
  findAnyUserByUsername,
  findUserByEmail,
  findUserById,
  listUsers as listUsersRepository,
  softDeleteUser,
  updateUser as updateUserRepository,
} from "@/app/api/users/repository";
import type {
  CreateUserInput,
  LoginInput,
  RegisterInput,
  UpdateUserInput,
} from "@/app/api/users/schema";

const SALT_ROUNDS = 10;

type TokenUser = {
  idUser: string;
  username: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "CLIENT";
};

export function toPublicUser<T extends { passwordHash: string | null }>(user: T) {
  const { passwordHash, ...rest } = user;
  return { ...rest, hasPassword: passwordHash !== null };
}

function issueToken(user: TokenUser) {
  return signJwt({
    idUser: user.idUser,
    username: user.username,
    email: user.email,
    role: user.role,
  });
}

async function ensureAvailable(email: string, username: string, idUser?: string) {
  const [existingEmail, existingUsername] = await Promise.all([
    findAnyUserByEmail(email),
    findAnyUserByUsername(username),
  ]);
  return !(
    (existingEmail && existingEmail.idUser !== idUser) ||
    (existingUsername && existingUsername.idUser !== idUser)
  );
}

export async function registerUser(input: RegisterInput) {
  return createStaffOrClient({ ...input, role: "CLIENT" });
}

export async function createStaffOrClient(input: CreateUserInput) {
  if (!(await ensureAvailable(input.email, input.username))) {
    return { error: "EMAIL_OR_USERNAME_TAKEN" as const };
  }

  const passwordHash = input.password
    ? await bcrypt.hash(input.password, SALT_ROUNDS)
    : null;
  const user = await createUser({
    username: input.username,
    email: input.email,
    role: input.role,
    passwordHash,
  });
  // El correo sale después de responder: un fallo de envío nunca frena el registro.
  if (user.role === "CLIENT") after(() => sendWelcomeEmail(user));

  return { user };
}

export async function loginUser(input: LoginInput) {
  const user = await findUserByEmail(input.email);
  if (!user?.passwordHash) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  return { user, token: await issueToken(user) };
}

/** Genera un username único a partir del correo (p. ej. "maria.lopez" → "maria.lopez", "maria.lopez-3f9a"). */
async function generateUsername(email: string) {
  const base =
    email
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "")
      .slice(0, 24) || "clienta";
  const candidate = base.length >= 3 ? base : `${base}-${randomBytes(2).toString("hex")}`;
  if (!(await findAnyUserByUsername(candidate))) return candidate;
  return `${base.slice(0, 24)}-${randomBytes(3).toString("hex")}`;
}

/**
 * Inicia sesión con Google:
 * 1. Si ya existe un usuario con ese googleId, lo usa.
 * 2. Si existe uno con el mismo correo (p. ej. un admin creado desde el
 *    dashboard), le vincula la cuenta de Google.
 * 3. Si no existe, crea una clienta nueva.
 */
export async function signInWithGoogle(
  profile: GoogleProfile
): Promise<
  | { error: "ACCOUNT_DISABLED" }
  | { user: NonNullable<Awaited<ReturnType<typeof findUserById>>>; token: string }
> {
  let user =
    (await findAnyUserByGoogleId(profile.googleId)) ??
    (await findAnyUserByEmail(profile.email));

  if (user?.deletedAt) {
    return { error: "ACCOUNT_DISABLED" };
  }

  if (user) {
    user = await updateUserRepository(user.idUser, {
      googleId: profile.googleId,
      fullName: user.fullName ?? profile.fullName,
      avatarUrl: profile.avatarUrl,
    });
  } else {
    user = await createUser({
      username: await generateUsername(profile.email),
      email: profile.email,
      googleId: profile.googleId,
      fullName: profile.fullName,
      avatarUrl: profile.avatarUrl,
      role: "CLIENT",
    });
    const created = user;
    after(() => sendWelcomeEmail(created));
  }

  return { user, token: await issueToken(user) };
}

export async function getUserById(idUser: string) {
  return findUserById(idUser);
}

export async function getUsers() {
  const users = await listUsersRepository();
  return users.map(toPublicUser);
}

export async function updateUser(idUser: string, input: UpdateUserInput) {
  const user = await findUserById(idUser);
  if (!user) {
    return { error: "NOT_FOUND" as const };
  }

  if (
    !(await ensureAvailable(
      input.email ?? user.email,
      input.username ?? user.username,
      idUser
    ))
  ) {
    return { error: "EMAIL_OR_USERNAME_TAKEN" as const };
  }

  const passwordHash = input.password
    ? await bcrypt.hash(input.password, SALT_ROUNDS)
    : undefined;
  const updatedUser = await updateUserRepository(idUser, {
    username: input.username,
    email: input.email,
    role: input.role,
    passwordHash,
  });

  return { user: updatedUser };
}

export async function updateUserPhone(idUser: string, phone: string) {
  return updateUserRepository(idUser, { phone });
}

export async function deleteUser(idUser: string) {
  const user = await findUserById(idUser);
  if (!user) {
    return { error: "NOT_FOUND" as const };
  }

  await softDeleteUser(idUser);
  return { user };
}
