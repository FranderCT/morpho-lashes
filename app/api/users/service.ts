import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { after } from "next/server";
import { signJwt } from "@/lib/jwt";
import type { GoogleProfile } from "@/lib/google-oauth";
import { sendWelcomeEmail } from "@/modules/mail/service";
import {
  claimWelcomeEmail,
  countPendingWelcome,
  createUser,
  findAnyUserByEmail,
  findAnyUserByGoogleId,
  findAnyUserByUsername,
  findUserByEmail,
  findUserById,
  listPendingWelcome,
  listUsers as listUsersRepository,
  releaseWelcomeEmail,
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
/** Tope por envío masivo: cabe en el tiempo de la función y en la cuota diaria de Brevo. */
const WELCOME_BATCH = 50;
/** Fallos seguidos que indican un problema general (configuración o cuota): no insistir. */
const MAX_CONSECUTIVE_FAILURES = 3;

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

type WelcomeRecipient = { idUser: string; email: string; fullName: string | null };

/** Envía la bienvenida una sola vez; si falla queda pendiente para reintentar desde el panel. */
async function deliverWelcomeEmail(user: WelcomeRecipient) {
  if (!(await claimWelcomeEmail(user.idUser))) return "ALREADY_SENT" as const;
  if (await sendWelcomeEmail(user)) return "SENT" as const;
  await releaseWelcomeEmail(user.idUser);
  return "FAILED" as const;
}

/** Envía la bienvenida a las clientas pendientes (o solo a una). */
export async function sendPendingWelcomeEmails(idUser?: string) {
  const pending = await listPendingWelcome(WELCOME_BATCH, idUser);
  let sent = 0;
  let failed = 0;
  let streak = 0;

  // De una en una para no chocar con los límites de Brevo.
  for (const user of pending) {
    const result = await deliverWelcomeEmail(user);
    if (result === "SENT") sent++;
    if (result === "FAILED") failed++;
    streak = result === "FAILED" ? streak + 1 : 0;
    if (streak >= MAX_CONSECUTIVE_FAILURES) break;
  }

  return { sent, failed, remaining: await countPendingWelcome() };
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
  if (user.role === "CLIENT") after(() => deliverWelcomeEmail(user));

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
    after(() => deliverWelcomeEmail(created));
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
