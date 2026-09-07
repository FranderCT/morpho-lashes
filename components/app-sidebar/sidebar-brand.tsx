import Link from "next/link";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const BRAND_NAME = "Morpho Lashes";

export function SidebarBrand() {
  const { setOpenMobile, isMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          tooltip={BRAND_NAME}
          render={
            <Link
              href="/dashboard"
              onClick={() => {
                if (isMobile) {
                  setOpenMobile(false);
                }
              }}
            />
          }
        >
          <div className="flex aspect-square size-9 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
            ML
          </div>
          <div className="grid flex-1 text-left leading-tight">
            <span className="truncate text-sm font-semibold">{BRAND_NAME}</span>
            <span className="text-muted-foreground truncate text-xs">
              Panel administrativo
            </span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
