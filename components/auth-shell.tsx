import type { ReactNode } from "react";
import { BrandMark, PRODUCT_NAME } from "@/components/brand-mark";

/** Botones de las pantallas de acceso: redondos, 48 px, a lo ancho. */
export const AUTH_BUTTON_CLASS = "h-12 w-full rounded-full text-[15px]";

/** Campos de acceso: rellenos, 48 px, fondo azul suave al enfocar (diseño de planillas-cr). */
export const AUTH_INPUT_CLASS =
  "h-12 w-full rounded-xl border-0 bg-muted/70 px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:bg-primary/8 aria-invalid:bg-destructive/10";

/** Marco de las pantallas de acceso: una columna centrada y plana, con el isotipo arriba. */
export function AuthShell({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background px-6">
      <main className="flex flex-1 items-center justify-center py-12">
        <div className="flex w-full max-w-[380px] flex-col gap-7">
          <div className="flex flex-col items-center gap-5 text-center">
            <BrandMark className="size-11 text-base" />
            <div className="flex flex-col gap-2">
              <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
              <p className="text-[15px] text-muted-foreground">{description}</p>
            </div>
          </div>
          {children}
          {footer && <p className="text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </main>
      <p className="pb-8 text-center text-xs text-muted-foreground/80">© {new Date().getFullYear()} {PRODUCT_NAME}</p>
    </div>
  );
}
