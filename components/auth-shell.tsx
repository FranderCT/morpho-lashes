import type { ReactNode } from "react";
import { PRODUCT_NAME } from "@/components/brand-mark";
import { Logo } from "@/components/logo";
import { PageBreadcrumb } from "@/components/page-breadcrumb";

/** Botones de las pantallas de acceso: redondos, 48 px, a lo ancho. */
export const AUTH_BUTTON_CLASS = "h-12 w-full rounded-full text-[15px]";

/** Marco de las pantallas de acceso: una columna centrada y plana, con el logo arriba. */
export function AuthShell({
  crumb,
  title,
  description,
  footer,
  children,
}: {
  /** Nombre de la página en el breadcrumb. */
  crumb: string;
  title: string;
  description: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background px-6">
      <div className="pt-4">
        <PageBreadcrumb home={{ label: "Inicio", href: "/" }} items={[{ label: crumb }]} />
      </div>
      <main className="flex flex-1 items-center justify-center py-12">
        <div className="flex w-full max-w-[380px] flex-col gap-7">
          <div className="flex flex-col items-center gap-5 text-center">
            <Logo className="mb-2 w-52" />
            <div className="flex flex-col gap-2">
              <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
              <p className="text-[15px] text-muted-foreground">{description}</p>
            </div>
          </div>
          {children}
          {footer && <p className="text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </main>
      <p className="pb-8 text-center text-xs text-foreground">© {new Date().getFullYear()} {PRODUCT_NAME}</p>
    </div>
  );
}
