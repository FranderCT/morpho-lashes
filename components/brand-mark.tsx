import { cn } from "@/lib/utils";

export const APP_NAME = "Morpho";
export const PRODUCT_NAME = "Morpho Lashes";
export const APP_TAGLINE = "Lashes";

/** Isotipo de Morpho: anillo con la inicial, en el azul de la UI. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full border-[3px] border-foreground text-sm font-bold text-foreground",
        className,
      )}
    >
      M
    </span>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <BrandMark />
      <span className="grid flex-1 text-left leading-tight">
        <span className="truncate text-sm font-semibold">{APP_NAME}</span>
        <span className="truncate text-xs text-muted-foreground">{APP_TAGLINE}</span>
      </span>
    </span>
  );
}
