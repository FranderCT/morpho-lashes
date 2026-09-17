"use client";

import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { Service } from "./types";

type DeleteServiceDialogProps = {
  service: Service | null;
  isPending: boolean;
  errorMessage?: string;
  onClose: () => void;
  onConfirm: (service: Service) => void;
};

export function DeleteServiceDialog({
  service,
  isPending,
  errorMessage,
  onClose,
  onConfirm,
}: DeleteServiceDialogProps) {
  return (
    <Dialog
      open={Boolean(service)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar servicio</DialogTitle>
          <DialogDescription>
            {service
              ? `Se ocultará “${service.name}” de las reservas. Las citas ya agendadas conservarán el servicio.`
              : "Confirma la eliminación del servicio."}
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => service && onConfirm(service)}
          >
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Eliminar servicio
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
