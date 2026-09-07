"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DashboardBreadcrumb } from "@/components/dashboard-breadcrumb";
import { ImportScheduleDialog } from "@/components/import-schedule-dialog";
import { Button } from "@/components/ui/button";
import { formatWeekRange } from "@/lib/format-date";
import { getMondayOfWeek } from "@/lib/schedule-week";
import { AppointmentsAgenda } from "./appointments-agenda";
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <DashboardBreadcrumb page="Citas" />

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Citas</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {weekSlots.length
              ? `${weekSlots.length} horario(s) esta semana`
              : "No hay horarios cargados esta semana"}
          </p>
        </div>

        <div className="flex gap-2">
          <ImportScheduleDialog />
          <CreateSlotDialog
            key={createKey}
            open={createOpen}
            onOpenChange={handleCreateOpenChange}
            weekStart={weekStart}
            isPending={createMutation.isPending}
            onSubmit={(date) => createMutation.mutate(date)}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Semana anterior"
            onClick={() => setWeekStart((current) => addDays(current, -7))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
          >
            Hoy
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Semana siguiente"
            onClick={() => setWeekStart((current) => addDays(current, 7))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <span className="text-sm font-medium capitalize">
          Semana del {formatWeekRange(weekStart)}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <AppointmentsAgenda
          weekStart={weekStart}
          slots={weekSlots}
          isLoading={isLoading}
          onDelete={setSlotToDelete}
          onRelease={setSlotToRelease}
          onConfirm={(slot) => confirmMutation.mutate(slot.idSlot)}
        />
      </div>

      <DeleteSlotDialog
        slot={slotToDelete}
        isPending={deleteMutation.isPending}
        onClose={() => setSlotToDelete(null)}
        onConfirm={(idSlot) => deleteMutation.mutate(idSlot)}
      />

      <ReleaseSlotDialog
        slot={slotToRelease}
        isPending={releaseMutation.isPending}
        onClose={() => setSlotToRelease(null)}
        onConfirm={(idSlot) => releaseMutation.mutate(idSlot)}
      />
    </div>
  );
}
