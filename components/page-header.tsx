import type { ReactNode } from "react";
import { PageBreadcrumb } from "./page-breadcrumb";

/**
 * Cabecera estándar de listados: breadcrumb + título + descripción/contador.
 * `actions` va a la derecha del título (p. ej. «Nuevo …»). No usamos botones flotantes.
 */
export function PageHeader({
  crumb,
  title,
  description,
  actions,
  size = "default",
}: {
  /** Texto de la página actual, o la ruta completa (los anteriores con href). */
  crumb: string | { label: string; href?: string }[];
  title: string;
  description?: string;
  actions?: ReactNode;
  /** `lg`: título grande para páginas de un solo formulario (crear/editar). `md`: listas estilo Google (24 px, peso normal). */
  size?: "default" | "md" | "lg";
}) {
  return (
    <>
      <PageBreadcrumb items={typeof crumb === "string" ? [{ label: crumb }] : crumb} />
      <div
        className={
          size === "default"
            ? "flex items-center justify-between gap-4"
            : "flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch"
        }
      >
        <div className="min-w-0">
          <h1
            className={
              size === "lg"
                ? "text-3xl font-semibold tracking-tight"
                : size === "md"
                  ? "text-2xl font-normal tracking-tight"
                  : "text-xl font-semibold tracking-tight"
            }
          >
            {title}
          </h1>
          {description && (
            <p className={size === "lg" ? "mt-1.5 text-[15px] text-muted-foreground" : "text-sm text-muted-foreground"}>
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div
            className={
              size === "default"
                ? "flex shrink-0 items-center gap-2"
                : "flex shrink-0 items-center gap-2 max-sm:grid max-sm:grid-cols-2"
            }
          >
            {actions}
          </div>
        )}
      </div>
    </>
  );
}
