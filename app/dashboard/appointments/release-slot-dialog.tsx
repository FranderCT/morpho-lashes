"use client";

import { RotateCcw } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { longDateFormatter, timeFormatter } from "@/lib/format-date";
import type { AppointmentSlot } from "./types";

type ReleaseSlotDialogProps = {
  slot: AppointmentSlot | null;
  isPending: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (idSlot: string) => void;
};

export function ReleaseSlotDialog({ slot, isPending, error, onClose, onConfirm }: ReleaseSlotDialogProps) {
  return (
    <ConfirmDialog
      open={!!slot}
      tone="primary"
      icon={RotateCcw}
      title="¿Liberar reserva?"
      description={
        slot && (
          <>
            Se cancela la reserva de <strong>{slot.customerName}</strong> del{" "}
            {longDateFormatter.format(new Date(slot.startAt))} a las <span className="whitespace-nowrap">{timeFormatter.format(new Date(slot.startAt))}</span>{" "}
            El horario vuelve a estar disponible en la página de reservas.
          </>
        )
      }
      confirmLabel="Liberar horario"
      pendingLabel="Liberando…"
      cancelLabel="Volver"
      pending={isPending}
      error={error}
      onClose={onClose}
      onConfirm={() => slot && onConfirm(slot.idSlot)}
    />
  );
}
