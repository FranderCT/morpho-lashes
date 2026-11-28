"use client";

import { useState } from "react";
import { AppointmentDateTimeFields } from "@/components/appointment-datetime-fields";
import { FormDialogContent } from "@/components/form-dialog";
import { Dialog } from "@/components/ui/dialog";
import {
  buildDateTime,
  emptyDateTimeValue,
  type AppointmentDateTimeValue,
} from "@/lib/appointment-datetime";

type CreateSlotDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weekStart: Date;
  /** Día y hora ya elegidos (p. ej. al hacer clic en un hueco del calendario). */
  initialValue?: AppointmentDateTimeValue | null;
  isPending: boolean;
  error?: string | null;
  onSubmit: (date: Date) => void;
};

/** Diálogo controlado; quien lo usa pone los botones que lo abren y lo re-monta con `key` para reiniciarlo. */
export function CreateSlotDialog({
  open,
  onOpenChange,
  weekStart,
  initialValue,
  isPending,
  error,
  onSubmit,
}: CreateSlotDialogProps) {
  const [dateTime, setDateTime] = useState<AppointmentDateTimeValue>(initialValue ?? emptyDateTimeValue);
  const date = buildDateTime(dateTime);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        formId="create-slot-form"
        title="Nuevo horario"
        description="Aparece de inmediato en la página de reservas."
        submitLabel="Agregar horario"
        pendingLabel="Agregando…"
        isPending={isPending}
        canSubmit={!!date}
        error={error}
        onCancel={() => onOpenChange(false)}
        onSubmit={() => date && onSubmit(date)}
      >
        <AppointmentDateTimeFields
          weekStart={weekStart}
          value={dateTime}
          onChange={setDateTime}
          disabled={isPending}
        />
      </FormDialogContent>
    </Dialog>
  );
}
