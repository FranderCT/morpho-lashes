"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { navGroupsForRole } from "@/components/app-sidebar/navigation";
import { PageHeader } from "@/components/page-header";
import { AVATAR_TONE } from "@/components/user-avatar";
import { useSession } from "@/hooks/useSession";
import { cn } from "@/lib/utils";

const DESCRIPTIONS: Record<string, string> = {
  "/dashboard/appointments": "Horarios de la semana, reservas y confirmaciones.",
  "/dashboard/services": "Tipos de servicio, precios e imágenes.",
  "/dashboard/billing": "Cobros, facturas y descuento por fidelidad.",
  "/dashboard/claude": "Conecta Claude para gestionar Morpho desde el celular.",
  "/dashboard/users": "Accesos del equipo y clientas registradas.",
};

export default function DashboardPage() {
  const { data: user } = useSession();
  const firstName = (user?.fullName ?? user?.username ?? "").split(" ")[0];
  const sections = navGroupsForRole(user?.role)
    .flatMap((group) => group.items)
    .filter((item) => item.href !== "/dashboard");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumb={[]}
        title={firstName ? `Hola, ${firstName}` : "Inicio"}
        description="Bienvenida al panel de Morpho Lash."
        size="md"
      />

      <div className="mt-2 overflow-hidden rounded-xl border bg-card">
        {sections.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-4 border-b px-6 py-4 transition-colors last:border-0 hover:bg-muted"
          >
            <span
              className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", AVATAR_TONE)}
            >
              <item.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{item.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{DESCRIPTIONS[item.href]}</span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </div>
  );
}
