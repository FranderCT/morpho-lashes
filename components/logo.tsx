import { LOGO_LAYOUTS } from "@/components/logo-paths";
import { cn } from "@/lib/utils";

/**
 * Logotipo «morpho lash». `stacked` es el principal; `horizontal` es para barras de poca altura.
 * El tamaño se controla con el ancho (`w-*`) y los colores con --brand-main / --brand-sub.
 */
export function Logo({
  variant = "stacked",
  className,
}: {
  variant?: keyof typeof LOGO_LAYOUTS;
  className?: string;
}) {
  const { viewBox, main, sub } = LOGO_LAYOUTS[variant];
  return (
    <svg role="img" aria-label="Morpho Lash" viewBox={viewBox} className={cn("h-auto shrink-0", className)}>
      <path d={main} className="fill-(--brand-main)" />
      <path d={sub} className="fill-(--brand-sub)" />
    </svg>
  );
}
