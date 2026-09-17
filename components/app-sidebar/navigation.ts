import { CalendarDays, Home, Sparkles, Users, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /**
   * Si es true, el item se marca activo solo cuando la ruta coincide
   * exactamente. Util para el dashboard raiz.
   */
  exact?: boolean;
  /**
   * Si es true, el item aparece como acceso directo fijo en la barra de
   * navegacion inferior en mobile (maximo 4, el resto va en "Mas").
   */
  primary?: boolean;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

/**
 * Configuracion declarativa del sidebar.
 * Para agregar un item nuevo basta con anadirlo al grupo correspondiente,
 * o crear un nuevo grupo. No es necesario tocar ningun componente.
 */
export const navGroups: NavGroup[] = [
  {
    label: "General",
    items: [
      { href: "/dashboard", label: "Inicio", icon: Home, exact: true, primary: true },
      { href: "/dashboard/appointments", label: "Citas", icon: CalendarDays, primary: true },
      { href: "/dashboard/services", label: "Servicios", icon: Sparkles, primary: true },
      { href: "/dashboard/users", label: "Usuarios", icon: Users },
    ],
  },
];
