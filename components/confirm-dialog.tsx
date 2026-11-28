"use client";

import type { LucideIcon } from "lucide-react";
import { Trash2 } from "lucide-react";
import { FormAlert } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * Confirmación estilo planillas-cr (`empresa-eliminar.png`): ícono en un cuadro de color,
 * título en pregunta, descripción y acciones en píldora a la derecha.
 * `tone="destructive"` para borrar; `tone="primary"` para acciones reversibles.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Eliminar",
  pendingLabel,
  cancelLabel = "Cancelar",
  icon: Icon = Trash2,
  tone = "destructive",
  pending,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  icon?: LucideIcon;
  tone?: "destructive" | "primary";
  pending: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const destructive = tone === "destructive";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-0 rounded-2xl p-7 sm:max-w-md [&>[data-slot=dialog-close]]:top-5 [&>[data-slot=dialog-close]]:right-5">
        <div
          className={cn(
            "flex size-10 items-center justify-center rounded-xl",
            destructive ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
          )}
        >
          <Icon className="size-5" />
        </div>
        <DialogTitle className="mt-4 text-xl leading-tight font-semibold">{title}</DialogTitle>
        <DialogDescription className="mt-2 text-[15px] leading-relaxed [&_strong]:font-medium [&_strong]:text-foreground">
          {description}
        </DialogDescription>
        {error && (
          <div className="mt-4">
            <FormAlert message={error} />
          </div>
        )}
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            className="h-10 rounded-full px-4 text-sm"
            onClick={onClose}
            disabled={pending}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            className="h-10 rounded-full px-6 text-sm"
            disabled={pending}
            onClick={onConfirm}
          >
            {pending && <Spinner data-icon="inline-start" />}
            {pending ? (pendingLabel ?? `${confirmLabel}…`) : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
