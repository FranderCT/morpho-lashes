"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AdminHeader } from "@/components/admin-header";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/useSession";
import { isStaff } from "@/lib/roles";
import { useSignOut } from "@/modules/auth/hooks/useSignOut";

function DashboardLoadingShell() {
  return (
    <div className="flex min-h-svh bg-background">
      <Skeleton className="hidden w-64 shrink-0 rounded-none md:block" />
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const signOut = useSignOut();
  const { replace } = useRouter();
  const { data: user, isLoading, isError } = useSession();
  const isClient = !!user && !isStaff(user.role);

  useEffect(() => {
    if (!isLoading && isError) void signOut();
  }, [isLoading, isError, signOut]);

  useEffect(() => {
    if (isClient) replace("/agendar");
  }, [isClient, replace]);

  if (isLoading) return <DashboardLoadingShell />;
  if (!user || isClient) return null;

  return (
    // Abierto por defecto en escritorio (☰ lo oculta); en móvil siempre arranca cerrado (sheet).
    <SidebarProvider defaultOpen>
      <AppSidebar user={user} />
      <SidebarInset className="flex flex-col">
        <AdminHeader user={user} />
        <main className="flex-1 px-4 pt-4 pb-[calc(var(--nav-reserve)+4.5rem)] md:px-6 md:pt-6 md:pb-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </SidebarInset>
      <MobileNav />
    </SidebarProvider>
  );
}
