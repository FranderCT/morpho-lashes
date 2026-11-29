import { Bot, CalendarDays, Home, ReceiptText, Users, type LucideIcon } from "lucide-react";
import { LashIcon } from "@/components/icons/lash-icon";
import type { Role } from "@/lib/roles";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Activo solo con coincidencia exacta (p. ej. el inicio del dashboard). */
  exact?: boolean;
  /** Si se define, solo estos roles ven el item. El proxy igual valida. */
  roles?: Role[];
};

export type NavGroup = { label: string; items: NavItem[] };

/** Configuración declarativa: para agregar una sección basta con añadirla aquí. */
export const navGroups: NavGroup[] = [
  { label: "General", items: [{ href: "/dashboard", label: "Inicio", icon: Home, exact: true }] },
  {
    label: "Estudio",
    items: [
      { href: "/dashboard/appointments", label: "Citas", icon: CalendarDays },
      { href: "/dashboard/services", label: "Servicios", icon: LashIcon },
      { href: "/dashboard/billing", label: "Facturación", icon: ReceiptText },
    ],
  },
  {
    label: "Plataforma",
    items: [
      { href: "/dashboard/claude", label: "Claude", icon: Bot },
      { href: "/dashboard/users", label: "Usuarios", icon: Users, roles: ["SUPER_ADMIN"] },
    ],
  },
];

export function navGroupsForRole(role: Role | undefined): NavGroup[] {
  return navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || (!!role && item.roles.includes(role))),
    }))
    .filter((group) => group.items.length > 0);
}

/** Barra inferior en móvil: solo lo de uso diario. El resto queda en el menú lateral. */
const MOBILE_HREFS = ["/dashboard", "/dashboard/appointments", "/dashboard/billing", "/dashboard/services"];
export const mobileNavItems = MOBILE_HREFS.map(
  (href) => navGroups.flatMap((g) => g.items).find((i) => i.href === href)!,
);

export const isActive = (pathname: string | null, item: NavItem) =>
  !!pathname &&
  (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));
