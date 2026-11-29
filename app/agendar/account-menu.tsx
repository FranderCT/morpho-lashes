"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { UserAvatar, getInitials } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/useSession";
import { signOutService } from "@/modules/auth/services/auth-service";

/** Cuenta de la clienta en las páginas de reserva: avatar con «Cerrar sesión». Sin sesión no muestra nada. */
export function AccountMenu() {
  const queryClient = useQueryClient();
  const { data: sessionUser, isLoading } = useSession();
  const displayName = sessionUser ? (sessionUser.fullName ?? sessionUser.username) : "";

  async function handleSignOut() {
    await signOutService();
    // `reset` avisa a quienes ya muestran la sesión y vuelve a consultarla;
    // quitarla de la caché los dejaba con el usuario anterior en pantalla.
    await queryClient.resetQueries({ queryKey: ["session"] });
  }

  if (isLoading) return <Skeleton className="size-8 shrink-0 rounded-full" />;
  if (!sessionUser) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Cuenta"
        className="shrink-0 rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <UserAvatar initials={getInitials(displayName, sessionUser.email)} src={sessionUser.avatarUrl} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="mt-1 w-56 rounded-lg">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mi cuenta</DropdownMenuLabel>
          <div className="grid px-1.5 pb-1.5 text-sm leading-tight">
            <span className="truncate font-medium">{displayName}</span>
            <span className="truncate text-xs text-muted-foreground">{sessionUser.email}</span>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void handleSignOut()}>
            <LogOut className="size-4" /> Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
