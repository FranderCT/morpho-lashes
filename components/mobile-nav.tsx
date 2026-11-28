"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useSidebar } from "@/components/ui/sidebar";
import { useTextFocus } from "@/hooks/use-text-focus";
import { cn } from "@/lib/utils";
import { isActive, mobileNavItems } from "./app-sidebar/navigation";

const BUTTON = "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors min-[400px]:size-12";

/** Barra inferior estilo Instagram con liquid glass, fija y pegada abajo. Solo móvil; incluye el botón hamburguesa del sidebar. */
export function MobileNav() {
  // Ver AppSidebar: en rutas dinámicas la ruta llega después; sin ella no se resalta nada.
  return (
    <Suspense fallback={<MobileNavView pathname="" />}>
      <MobileNavWithPath />
    </Suspense>
  );
}

function MobileNavWithPath() {
  return <MobileNavView pathname={usePathname()} />;
}

function MobileNavView({ pathname }: { pathname: string }) {
  const { openMobile, setOpenMobile } = useSidebar();
  // Si la página actual no está en la barra (secciones secundarias), se resalta el botón del menú.
  const inBar = mobileNavItems.some((item) => isActive(pathname, item));
  // Al escribir se oculta (se desvanece y baja) para dejar la pantalla libre al teclado.
  const typing = useTextFocus();

  return (
    <nav
      aria-label="Navegación principal"
      aria-hidden={typing || undefined}
      inert={typing}
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-(--nav-bottom) transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none min-[400px]:px-6 md:hidden",
        typing && "translate-y-6 opacity-0",
      )}
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full min-[400px]:gap-1.5 bg-white/65 p-2 ring-1 ring-black/10 backdrop-blur-2xl backdrop-saturate-200 [box-shadow:0_10px_30px_-6px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.8)] dark:bg-zinc-900/65 dark:ring-white/15 dark:[box-shadow:0_10px_30px_-6px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.15)]">
        {mobileNavItems.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                BUTTON,
                active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-foreground/5",
              )}
            >
              <item.icon className="size-5" />
            </Link>
          );
        })}

        <span aria-hidden className="mx-0.5 h-6 w-px bg-foreground/15" />

        <button
          type="button"
          aria-label="Abrir menú"
          aria-expanded={openMobile}
          onClick={() => setOpenMobile(!openMobile)}
          className={cn(
            BUTTON,
            openMobile
              ? "bg-primary text-primary-foreground"
              : !inBar
                ? "bg-foreground/10 text-foreground"
                : "text-foreground/80 hover:bg-foreground/5",
          )}
        >
          <Menu className="size-5" />
        </button>
      </div>
    </nav>
  );
}
