"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { Brand } from "@/components/brand-mark";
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

/** Barra superior de las páginas de reserva: marca y cuenta de la clienta. */
export function AgendarHeader() {
  const queryClient = useQueryClient();
  const { data: sessionUser, isLoading } = useSession();
  const displayName = sessionUser ? (sessionUser.fullName ?? sessionUser.username) : "";

  async function handleSignOut() {
    await signOutService();
    queryClient.removeQueries({ queryKey: ["session"] });
    void queryClient.invalidateQueries({ queryKey: ["session"] });
  }

  return (
    <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b bg-background px-4 md:px-6">
      <Brand />
      {isLoading ? (
        <Skeleton className="size-8 rounded-full" />
      ) : sessionUser ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Cuenta"
            className="rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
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
      ) : (
        <a
          href="/api/auth/google?returnTo=%2Fagendar"
          className="rounded-full px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
        >
          Iniciar sesión
        </a>
      )}
    </header>
  );
}
