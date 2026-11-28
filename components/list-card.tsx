import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Card con borde/sombra que resuelve los estados de un listado: cargando, error, vacío o contenido.
 * `plain`: sin card (ni borde, ni sombra, ni fondo), para listas planas.
 * `outlined` (estilo Google): borde fino sin sombra; `footer` (p. ej. `TablePagination`) va dentro, al pie.
 */
export function ListCard({
  isLoading,
  error,
  isEmpty,
  emptyIcon: EmptyIcon,
  emptyTitle,
  plain,
  outlined,
  footer,
  children,
}: {
  isLoading: boolean;
  error?: Error | null;
  isEmpty: boolean;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  plain?: boolean;
  outlined?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={
        plain ? "min-w-0" : outlined ? "min-w-0 overflow-hidden rounded-xl border bg-card" : "overflow-hidden rounded-xl border bg-card shadow-sm"
      }
    >
      {isLoading ? (
        <div className="divide-y">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="ml-auto hidden h-4 w-40 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <p className="py-12 text-center text-sm text-destructive">{error.message}</p>
      ) : isEmpty ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted">
            <EmptyIcon className="size-7 text-muted-foreground/40" />
          </div>
          <p className="text-sm font-medium">{emptyTitle}</p>
          <p className="text-xs text-muted-foreground">Prueba ajustando la búsqueda o los filtros</p>
        </div>
      ) : (
        <>
          {children}
          {footer}
        </>
      )}
    </div>
  );
}
