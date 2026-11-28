import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

export const PRODUCT_NAME = "Morpho Lash";

/** Marca compacta para barras superiores. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center", className)}>
      <Logo variant="horizontal" className="w-30" />
    </span>
  );
}
