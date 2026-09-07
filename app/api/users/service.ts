import bcrypt from "bcryptjs";
import { signJwt } from "@/lib/jwt";
import {
  createUser,
  findAnyUserByEmail,
  findAnyUserByUsername,
  findUserByEmail,
  findUserById,
  listUsers as listUsersRepository,
  softDeleteUser,
  updateUser as updateUserRepository,
} from "@/app/api/users/repository";
import type {
  LoginInput,
  RegisterInput,
  UpdateUserInput,
} from "@/app/api/users/schema";

const SALT_ROUNDS = 10;

export function toPublicUser<T extends { passwordHash: string }>(user: T) {
  return Object.fromEntries(
    Object.entries(user).filter(([key]) => key !== "passwordHash")
  ) as Omit<T, "passwordHash">;
}

export async function registerUser(input: RegisterInput) {
  const [existingEmail, existingUsername] = await Promise.all([
    findAnyUserByEmail(input.email),
    findAnyUserByUsername(input.username),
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

export async function getUsers() {
  const users = await listUsersRepository();
  return users.map(toPublicUser);
}

export async function updateUser(idUser: string, input: UpdateUserInput) {
  const user = await findUserById(idUser);
  if (!user) {
    return { error: "NOT_FOUND" as const };
  }

  const [existingEmail, existingUsername] = await Promise.all([
    input.email ? findAnyUserByEmail(input.email) : null,
    input.username ? findAnyUserByUsername(input.username) : null,
  ]);

  if (
    (existingEmail && existingEmail.idUser !== idUser) ||
    (existingUsername && existingUsername.idUser !== idUser)
  ) {
    return { error: "EMAIL_OR_USERNAME_TAKEN" as const };
  }

  const passwordHash = input.password
    ? await bcrypt.hash(input.password, SALT_ROUNDS)
    : undefined;
  const updatedUser = await updateUserRepository(idUser, {
    username: input.username,
    email: input.email,
    passwordHash,
  });

  return { user: updatedUser };
}

export async function deleteUser(idUser: string) {
  const user = await findUserById(idUser);
  if (!user) {
    return { error: "NOT_FOUND" as const };
  }

  await softDeleteUser(idUser);
  return { user };
}
