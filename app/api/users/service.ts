import bcrypt from "bcryptjs";
import { signJwt } from "@/src/lib/jwt";
import {
  createUser,
  findUserByEmail,
  findUserById,
  findUserByUsername,
} from "@/app/api/users/repository";
import type { LoginInput, RegisterInput } from "@/app/api/users/schema";

const SALT_ROUNDS = 10;

export function toPublicUser<T extends { passwordHash: string }>(user: T) {
  return Object.fromEntries(
    Object.entries(user).filter(([key]) => key !== "passwordHash")
  ) as Omit<T, "passwordHash">;
}

export async function registerUser(input: RegisterInput) {
  const [existingEmail, existingUsername] = await Promise.all([
    findUserByEmail(input.email),
    findUserByUsername(input.username),
  ]);

  if (existingEmail || existingUsername) {
    return { error: "EMAIL_OR_USERNAME_TAKEN" as const };
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await createUser({
    username: input.username,
    email: input.email,
    passwordHash,
  });

  return { user };
}

export async function loginUser(input: LoginInput) {
  const user = await findUserByEmail(input.email);
  if (!user) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  const token = await signJwt({
    idUser: user.idUser,
    username: user.username,
    email: user.email,
  });

  return { user, token };
}

export async function getUserById(idUser: string) {
  return findUserById(idUser);
}
