"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { longDateFormatter, timeFormatter } from "@/lib/format-date";
import type { AppointmentSlot } from "./types";

type DeleteSlotDialogProps = {
  slot: AppointmentSlot | null;
  isPending: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (idSlot: string) => void;
};

export function DeleteSlotDialog({ slot, isPending, error, onClose, onConfirm }: DeleteSlotDialogProps) {
  const hasCustomer = slot?.status === "BOOKED" || slot?.status === "CONFIRMED";
  return (
    <ConfirmDialog
      open={!!slot}
      title="¿Eliminar horario?"
      description={
        slot && (
          <>
            Se eliminará el horario del <strong>{longDateFormatter.format(new Date(slot.startAt))}</strong> a las{" "}
            <strong className="whitespace-nowrap">{timeFormatter.format(new Date(slot.startAt))}</strong>
            {hasCustomer && (
              <>
                {" "}
                Ya está reservado por <strong>{slot.customerName}</strong>; avísale antes.
              </>
            )}
          </>
        )
      }
      confirmLabel="Eliminar"
      pendingLabel="Eliminando…"
      pending={isPending}
      error={error}
      onClose={onClose}
      onConfirm={() => slot && onConfirm(slot.idSlot)}
    />
  );
}
