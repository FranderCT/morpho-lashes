import { cn } from "@/lib/utils";

/** Estado estilo Google: punto de color + texto («● Visible»). */
export function StatusDot({
  active,
  activeLabel = "Activa",
  inactiveLabel = "Inactiva",
  className,
}: {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm",
        active ? "text-foreground" : "text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden className={cn("size-2 rounded-full", active ? "bg-emerald-600" : "bg-muted-foreground/50")} />
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}
