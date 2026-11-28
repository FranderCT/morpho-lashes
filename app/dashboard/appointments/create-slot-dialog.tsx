"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AppointmentDateTimeFields } from "@/components/appointment-datetime-fields";
import { FormDialogContent } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
  buildDateTime,
  emptyDateTimeValue,
  type AppointmentDateTimeValue,
} from "@/lib/appointment-datetime";

type CreateSlotDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weekStart: Date;
  isPending: boolean;
  error?: string | null;
  onSubmit: (date: Date) => void;
};

export function CreateSlotDialog({
  open,
  onOpenChange,
  weekStart,
  isPending,
  error,
  onSubmit,
}: CreateSlotDialogProps) {
  const [dateTime, setDateTime] = useState<AppointmentDateTimeValue>(emptyDateTimeValue);
  const date = buildDateTime(dateTime);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button className="h-10 rounded-full px-5" />}>
        <Plus className="size-4" />
        Nuevo horario
      </DialogTrigger>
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
