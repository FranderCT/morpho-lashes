"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect } from "react";
import { LogOut } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/hooks/useSession";
import { useSignOut } from "@/modules/auth/hooks/useSignOut";
import { UserAvatar } from "@/components/app-sidebar/nav-user";
import { getInitials } from "@/components/app-sidebar/user-avatar-utils";

const AppSidebar = dynamic(
  () => import("@/components/app-sidebar").then((mod) => mod.AppSidebar),
  { loading: () => <Skeleton className="hidden w-64 shrink-0 rounded-none md:block" /> }
);

const BottomNav = dynamic(
  () => import("@/components/app-sidebar/bottom-nav").then((mod) => mod.BottomNav)
);

function DashboardLoadingShell() {
  return (
    <div className="flex min-h-svh bg-background">
      <Skeleton className="hidden w-64 shrink-0 rounded-none md:block" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Skeleton className="h-15 w-full rounded-none" />
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
      </div>
    </div>
  );
}

type HeaderUser = {
  username?: string | null;
  email?: string | null;
};

function DashboardHeader({ user }: { user: HeaderUser }) {
  const { isMobile } = useSidebar();
  const signOut = useSignOut();
  const initials = getInitials(user?.username, user?.email);

  return (
    <header className="sticky top-0 z-50 flex h-15 shrink-0 items-center justify-between border-b bg-background px-4">
      {!isMobile && <SidebarTrigger />}

      {isMobile && (
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
            ML
          </div>
          <span className="truncate text-sm font-semibold">Morpho Lashes</span>
        </Link>
      )}

      {isMobile && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex items-center justify-center rounded-lg focus-visible:outline-hidden"
              />
            }
          >
            <UserAvatar
              initials={initials}
              className="size-8 cursor-pointer border hover:opacity-80 transition-opacity"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mt-1 rounded-lg">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-2 py-1.5 text-left text-sm">
                  <UserAvatar initials={initials} className="size-8" />
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{user?.username ?? "Invitado"}</span>
                    {user?.email && (
                      <span className="text-muted-foreground truncate text-xs">
                        {user.email}
                      </span>
                    )}
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => void signOut()}>
                <LogOut className="mr-2 size-4" />
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const signOut = useSignOut();
  const { data: user, isLoading, isError } = useSession();

  useEffect(() => {
    if (!isLoading && isError) {
      void signOut();
    }
  }, [isLoading, isError, signOut]);

  if (isLoading) return <DashboardLoadingShell />;
  if (!user) return null;

  return (
    <SidebarProvider>
      <AppSidebar user={user} />
      <SidebarInset className="flex flex-col overflow-auto">
        <DashboardHeader user={user} />
        <main className="flex-1 overflow-auto p-4 pb-20 md:p-6 md:pb-6">{children}</main>
        <BottomNav />
      </SidebarInset>
    </SidebarProvider>
  );
}
