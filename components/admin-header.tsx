"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Brand, PRODUCT_NAME } from "@/components/brand-mark";
import { UserAvatar, getInitials } from "@/components/user-avatar";
import type { SessionUser } from "@/modules/auth/services/auth-service";
import { useSignOut } from "@/modules/auth/hooks/useSignOut";

/** Header sticky: ☰ + nombre del estudio a la izquierda, avatar con menú de cuenta a la derecha. */
export function AdminHeader({ user }: { user: SessionUser }) {
  const signOut = useSignOut();
  const displayName = user.fullName ?? user.username;

  return (
    <header className="sticky top-0 z-30 flex h-15 shrink-0 items-center justify-between gap-3 bg-background px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-2">
        {/* En móvil el menú se abre desde la barra inferior (MobileNav). */}
        <SidebarTrigger className="max-md:hidden" />
        <span className="truncate text-[15px] font-medium max-md:hidden">{PRODUCT_NAME}</span>
        <Link href="/dashboard" className="md:hidden">
          <Brand />
        </Link>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Cuenta"
          className="rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <UserAvatar initials={getInitials(displayName, user.email)} src={user.avatarUrl} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="mt-1 w-56 rounded-lg">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Mi cuenta</DropdownMenuLabel>
            <div className="grid px-1.5 pb-1.5 text-sm leading-tight">
              <span className="truncate font-medium">{displayName}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void signOut()}>
              <LogOut className="size-4" /> Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
