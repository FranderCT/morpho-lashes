"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ImportScheduleDialog } from "@/components/import-schedule-dialog";
import { Button } from "@/components/ui/button";
import { formatWeekRange } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { getMondayOfWeek } from "@/lib/schedule-week";
import { AppointmentsAgenda, STATUS_STYLES } from "./appointments-agenda";
import { CreateSlotDialog } from "./create-slot-dialog";
import { DeleteSlotDialog } from "./delete-slot-dialog";
import { ReleaseSlotDialog } from "./release-slot-dialog";
import {
  addDays,
  fetchAppointmentSlots,
  type AppointmentSlot,
} from "./types";

export default function AppointmentsPage() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));
  const [createOpen, setCreateOpen] = useState(false);
  const [createKey, setCreateKey] = useState(0);
  const [slotToDelete, setSlotToDelete] = useState<AppointmentSlot | null>(null);
  const [slotToRelease, setSlotToRelease] = useState<AppointmentSlot | null>(
    null
  );

  function handleCreateOpenChange(open: boolean) {
    setCreateOpen(open);
    if (!open) setCreateKey((current) => current + 1);
  }

  const { data: slots, isLoading } = useQuery({
    queryKey: ["appointment-slots"],
    queryFn: fetchAppointmentSlots,
  });

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);
  const weekSlots = useMemo(
    () =>
      (slots ?? []).filter((slot) => {
        const t = new Date(slot.startAt).getTime();
        return t >= weekStart.getTime() && t < weekEnd.getTime();
      }),
    [slots, weekStart, weekEnd]
  );

  const statusCounts = useMemo(() => {
    const counts = { AVAILABLE: 0, BOOKED: 0, CONFIRMED: 0 };
    for (const slot of weekSlots) counts[slot.status] += 1;
    return counts;
  }, [weekSlots]);

  const createMutation = useMutation({
    mutationFn: async (value: Date) => {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAt: value.toISOString() }),
      });
      if (!response.ok) throw new Error("No se pudo crear la cita.");
    },
    onSuccess: () => {
      createMutation.reset();
      handleCreateOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (idSlot: string) => {
      const response = await fetch(`/api/appointments/${idSlot}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("No se pudo eliminar la cita.");
    },
    onSuccess: () => {
      setSlotToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  const releaseMutation = useMutation({
    mutationFn: async (idSlot: string) => {
      const response = await fetch(`/api/appointments/${idSlot}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "release" }),
      });
      if (!response.ok) throw new Error("No se pudo liberar la reserva.");
    },
    onSuccess: () => {
      setSlotToRelease(null);
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async (idSlot: string) => {
      const response = await fetch(`/api/appointments/${idSlot}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm" }),
      });
      if (!response.ok) throw new Error("No se pudo confirmar la cita.");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumb="Citas"
        title="Citas"
        size="md"
        actions={
          <>
            <ImportScheduleDialog />
            <CreateSlotDialog
              key={createKey}
              open={createOpen}
              onOpenChange={(open) => {
                if (!open) createMutation.reset();
                handleCreateOpenChange(open);
              }}
              weekStart={weekStart}
              isPending={createMutation.isPending}
              error={createMutation.error?.message}
              onSubmit={(date) => createMutation.mutate(date)}
            />
          </>
        }
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full px-4"
            onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
          >
            Hoy
          </Button>
          <div className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label="Semana anterior"
              onClick={() => setWeekStart((current) => addDays(current, -7))}
            >
              <ChevronLeft className="size-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label="Semana siguiente"
              onClick={() => setWeekStart((current) => addDays(current, 7))}
            >
              <ChevronRight className="size-5" />
            </Button>
          </div>
          <span className="text-lg capitalize">{formatWeekRange(weekStart)}</span>
        </div>

        {weekSlots.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(STATUS_STYLES) as Array<keyof typeof STATUS_STYLES>).map((status) => (
              <span
                key={status}
                className="inline-flex h-8 items-center gap-2 rounded-full bg-muted/70 px-3 text-[13px] text-muted-foreground"
              >
                <span aria-hidden className={cn("size-2 rounded-full", STATUS_STYLES[status].dot)} />
                {STATUS_STYLES[status].label}
                <span className="font-medium text-foreground tabular-nums">{statusCounts[status]}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        <AppointmentsAgenda
          weekStart={weekStart}
          slots={weekSlots}
          isLoading={isLoading}
          onDelete={(slot) => {
            deleteMutation.reset();
            setSlotToDelete(slot);
          }}
          onRelease={(slot) => {
            releaseMutation.reset();
            setSlotToRelease(slot);
          }}
          onConfirm={(slot) => confirmMutation.mutate(slot.idSlot)}
        />
      </div>

      {confirmMutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {confirmMutation.error.message}
        </p>
      )}

      <DeleteSlotDialog
        slot={slotToDelete}
        isPending={deleteMutation.isPending}
        error={deleteMutation.error?.message}
        onClose={() => setSlotToDelete(null)}
        onConfirm={(idSlot) => deleteMutation.mutate(idSlot)}
      />

      <ReleaseSlotDialog
        slot={slotToRelease}
        isPending={releaseMutation.isPending}
        error={releaseMutation.error?.message}
        onClose={() => setSlotToRelease(null)}
        onConfirm={(idSlot) => releaseMutation.mutate(idSlot)}
      />
    </div>
  );
}
