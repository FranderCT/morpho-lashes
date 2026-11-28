export const ROLES = ["SUPER_ADMIN", "ADMIN", "CLIENT"] as const;

export type Role = (typeof ROLES)[number];

export const roleLabels: Record<Role, string> = {
  SUPER_ADMIN: "Super admin",
  ADMIN: "Admin",
  CLIENT: "Clienta",
};

/** Puede entrar al dashboard (citas, servicios, asistente). */
export function isStaff(role: Role | undefined | null): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

/** Puede ver y administrar usuarios. */
export function canManageUsers(role: Role | undefined | null): boolean {
  return role === "SUPER_ADMIN";
}

export function homePathForRole(role: Role): string {
  return isStaff(role) ? "/dashboard" : "/agendar";
}
