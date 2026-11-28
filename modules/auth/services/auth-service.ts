import type { Role } from "@/lib/roles";

export type SessionUser = {
  idUser: string;
  username: string;
  email: string;
  role: Role;
  fullName: string | null;
  avatarUrl: string | null;
  phone: string | null;
};

export async function getMe(): Promise<SessionUser> {
  const response = await fetch("/api/users/me");
  if (!response.ok) {
    throw new Error("UNAUTHORIZED");
  }
  const data = await response.json();
  return data.user as SessionUser;
}

export async function signOutService(): Promise<void> {
  await fetch("/api/users/logout", { method: "POST" });
}
