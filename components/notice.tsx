import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Aviso centrado para estados sin datos: no encontrado, sin permiso, sin organización… */
export function Notice({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-muted/50 px-6 py-12 text-center">
      <Icon className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-medium">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-3 flex w-full justify-center">{action}</div>}
    </div>
  );
}
