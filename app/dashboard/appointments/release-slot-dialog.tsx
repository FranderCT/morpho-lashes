"use client";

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
import { longDateFormatter, timeFormatter } from "@/lib/format-date";
import type { AppointmentSlot } from "./types";

type ReleaseSlotDialogProps = {
  slot: AppointmentSlot | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (idSlot: string) => void;
};

export function ReleaseSlotDialog({
  slot,
  isPending,
  onClose,
  onConfirm,
}: ReleaseSlotDialogProps) {
  return (
    <Dialog open={!!slot} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Liberar reserva</DialogTitle>
          <DialogDescription>
            {slot && (
              <>
                Se cancela la reserva de{" "}
                <span className="font-medium text-foreground">
                  {slot.customerName}
                </span>{" "}
                del {longDateFormatter.format(new Date(slot.startAt))} a las{" "}
                {timeFormatter.format(new Date(slot.startAt))}. El horario
                vuelve a aparecer como disponible en la agenda pública.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" onClick={onClose} />
            }
          >
            Volver
          </DialogClose>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => slot && onConfirm(slot.idSlot)}
          >
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Liberar horario
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
