"use client";

import { FormAlert } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * Contenido de un diálogo con formulario (mismo lenguaje que las tarjetas de formulario):
 * título grande, cuerpo con aire y pie con «Cancelar» de texto + acción principal en píldora.
 * Va dentro de `<Dialog>`; el trigger lo pone quien lo usa.
 */
export function FormDialogContent({
  title,
  description,
  children,
  submitLabel,
  pendingLabel,
  isPending,
  canSubmit = true,
  error,
  formId,
  onCancel,
  onSubmit,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  isPending?: boolean;
  canSubmit?: boolean;
  error?: string | null;
  formId: string;
  onCancel: () => void;
  /** Sin `onSubmit` no hay botón principal (p. ej. mientras se analiza una imagen). */
  onSubmit?: () => void;
  className?: string;
}) {
  return (
    <DialogContent
      className={cn(
        "max-h-[90vh] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-lg [&>[data-slot=dialog-close]]:top-5 [&>[data-slot=dialog-close]]:right-5",
        className,
      )}
    >
      <DialogHeader className="gap-1.5 px-7 pt-7">
        <DialogTitle className="text-xl leading-tight font-semibold">{title}</DialogTitle>
        {description && <DialogDescription className="text-[15px] leading-relaxed">{description}</DialogDescription>}
      </DialogHeader>
      <form
        id={formId}
        className="flex flex-col gap-6 px-7 py-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit && !isPending) onSubmit?.();
        }}
      >
        {children}
        {error && <FormAlert message={error} />}
      </form>
      <div className="flex items-center justify-end gap-2 px-7 pb-7">
        <Button
          type="button"
          variant="ghost"
          className="h-10 rounded-full px-4 text-sm text-foreground hover:bg-muted hover:text-foreground"
          onClick={onCancel}
        >
          Cancelar
        </Button>
        {onSubmit && submitLabel && (
          <Button
            type="submit"
            form={formId}
            className="h-10 rounded-full px-6 text-sm"
            disabled={isPending || !canSubmit}
          >
            {isPending && <Spinner data-icon="inline-start" />}
            {isPending ? (pendingLabel ?? submitLabel) : submitLabel}
          </Button>
        )}
      </div>
    </DialogContent>
  );
}
