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

type DeleteSlotDialogProps = {
  slot: AppointmentSlot | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (idSlot: string) => void;
};

export function DeleteSlotDialog({
  slot,
  isPending,
  onClose,
  onConfirm,
}: DeleteSlotDialogProps) {
  return (
    <Dialog open={!!slot} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar horario</DialogTitle>
          <DialogDescription>
            {slot && (
              <>
                Vas a eliminar el horario del{" "}
                {longDateFormatter.format(new Date(slot.startAt))} a las{" "}
                {timeFormatter.format(new Date(slot.startAt))}.
                {slot.status === "BOOKED" &&
                  " Esta cita ya está reservada por una clienta."}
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
            Cancelar
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => slot && onConfirm(slot.idSlot)}
          >
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
