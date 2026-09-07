"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AppointmentDateTimeFields } from "@/components/appointment-datetime-fields";
import {
  buildDateTime,
  emptyDateTimeValue,
  type AppointmentDateTimeValue,
} from "@/lib/appointment-datetime";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

type CreateSlotDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weekStart: Date;
  isPending: boolean;
  onSubmit: (date: Date) => void;
};

export function CreateSlotDialog({
  open,
  onOpenChange,
  weekStart,
  isPending,
  onSubmit,
}: CreateSlotDialogProps) {
  const [dateTime, setDateTime] = useState<AppointmentDateTimeValue>(
    emptyDateTimeValue
  );

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = buildDateTime(dateTime);
    if (!date) return;
    onSubmit(date);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        Nuevo horario
      </DialogTrigger>
      <DialogContent className="gap-6 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuevo horario disponible</DialogTitle>
          <DialogDescription>
            Se mostrará de inmediato en la página pública de agendamiento.
          </DialogDescription>
        </DialogHeader>
        <form
          id="create-slot-form"
          onSubmit={handleCreate}
          className="flex flex-col gap-4"
        >
          <AppointmentDateTimeFields
            weekStart={weekStart}
            value={dateTime}
            onChange={setDateTime}
            disabled={isPending}
          />
        </form>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button type="submit" form="create-slot-form" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Agregar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
