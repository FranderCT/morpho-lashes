"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { ImportScheduleDialog } from "@/components/import-schedule-dialog";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import type { AppointmentDateTimeValue } from "@/lib/appointment-datetime";
import { getMondayOfWeek } from "@/lib/schedule-week";
import { cn } from "@/lib/utils";
import { useAppointmentsRealtime } from "@/modules/appointments/use-realtime";
import { AppointmentsAgenda } from "./appointments-agenda";
import {
  STATUS_LABEL,
  STATUS_SWATCH,
  formatPeriodTitle,
  startOfDay,
  toDateTimeValue,
  toDayKey,
  type CalendarView,
} from "./calendar-utils";
import { CreateSlotDialog } from "./create-slot-dialog";
import { DeleteSlotDialog } from "./delete-slot-dialog";
import { ReleaseSlotDialog } from "./release-slot-dialog";
import { TimeGrid } from "./time-grid";
import { addDays, fetchAppointmentSlots, type AppointmentSlot } from "./types";
import { WeekStrip } from "./week-strip";

const VIEW_OPTIONS: Array<{ value: CalendarView; label: string }> = [
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "list", label: "Lista" },
];

function subscribeToClock(onChange: () => void) {
  const id = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(id);
}

/** Minuto actual; `null` en el servidor para no desalinear la hidratación. */
function useNow(): Date | null {
  const minute = useSyncExternalStore(
    subscribeToClock,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  );
  return minute === null ? null : new Date(minute * 60_000);
}

export default function AppointmentsPage() {
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const now = useNow();
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [viewChoice, setViewChoice] = useState<CalendarView | null>(null);
  const view: CalendarView = viewChoice ?? (isMobile ? "day" : "week");
  const [create, setCreate] = useState<{ open: boolean; key: number; initial: AppointmentDateTimeValue | null }>({
    open: false,
    key: 0,
    initial: null,
  });
  const [slotToDelete, setSlotToDelete] = useState<AppointmentSlot | null>(null);
  const [slotToRelease, setSlotToRelease] = useState<AppointmentSlot | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Las reservas de las clientas aparecen al momento, sin recargar.
  const connected = useAppointmentsRealtime("appointment-slots");
  const { data: slots, isLoading } = useQuery({
    refetchInterval: connected ? 60_000 : 5_000,
    queryKey: ["appointment-slots"],
    queryFn: fetchAppointmentSlots,
  });

  const weekStart = useMemo(() => getMondayOfWeek(anchor), [anchor]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart]);
  const visibleDays = view === "day" ? [anchor] : weekDays;

  const weekSlots = useMemo(() => {
    const from = weekStart.getTime();
    const to = addDays(weekStart, 7).getTime();
    return (slots ?? []).filter((slot) => {
      const time = new Date(slot.startAt).getTime();
      return time >= from && time < to;
    });
  }, [slots, weekStart]);

  const anchorKey = toDayKey(anchor);
  const visibleSlots = useMemo(
    () => (view === "day" ? weekSlots.filter((slot) => toDayKey(new Date(slot.startAt)) === anchorKey) : weekSlots),
    [view, weekSlots, anchorKey],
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
      setCreate((current) => ({ ...current, open: false }));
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


  function openCreate(date?: Date) {
    createMutation.reset();
    setCreate((current) => ({ open: true, key: current.key + 1, initial: date ? toDateTimeValue(date) : null }));
  }

  function handleCreateOpenChange(open: boolean) {
    if (!open) createMutation.reset();
    setCreate((current) => ({ ...current, open }));
  }

  function step(direction: 1 | -1) {
    setAnchor((current) => addDays(current, direction * (view === "day" ? 1 : 7)));
  }

  const handleDelete = (slot: AppointmentSlot) => {
    deleteMutation.reset();
    setSlotToDelete(slot);
  };
  const handleRelease = (slot: AppointmentSlot) => {
    releaseMutation.reset();
    setSlotToRelease(slot);
  };
  const handleConfirm = (slot: AppointmentSlot) => confirmMutation.mutate(slot.idSlot);

  return (
    <div className="flex flex-col gap-4">
      <PageBreadcrumb items={[{ label: "Citas" }]} />
      <h1 className="sr-only">Citas</h1>

      {/* Barra estilo Google Calendar */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 sm:gap-x-3">
        <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => setAnchor(startOfDay(new Date()))}>
          Hoy
        </Button>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-full"
            aria-label={view === "day" ? "Día anterior" : "Semana anterior"}
            onClick={() => step(-1)}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-full"
            aria-label={view === "day" ? "Día siguiente" : "Semana siguiente"}
            onClick={() => step(1)}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
        <h2 className="order-first basis-full text-[22px] sm:order-none sm:basis-auto">{formatPeriodTitle(visibleDays)}</h2>

        <div className="ml-auto flex items-center gap-2">
          <Select
            items={VIEW_OPTIONS}
            value={view}
            onValueChange={(value) => value && setViewChoice(value as CalendarView)}
          >
            <SelectTrigger
              aria-label="Vista"
              className="h-10 gap-2 rounded-full px-4 text-sm font-medium data-[size=default]:h-10"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VIEW_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ImportScheduleDialog
            onImported={(firstDate, created) => {
              setAnchor(startOfDay(firstDate));
              setImportNotice(
                created === 1 ? "Se importó 1 horario." : `Se importaron ${created} horarios.`,
              );
            }}
          />
          <Button className="hidden h-10 rounded-full px-5 sm:inline-flex" onClick={() => openCreate()}>
            <Plus className="size-4" />
            Nuevo horario
          </Button>
        </div>
      </div>

      {importNotice && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-600 py-2 pr-2 pl-4 text-sm text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          <span className="flex-1">{importNotice}</span>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-current hover:bg-muted"
            aria-label="Cerrar aviso"
            onClick={() => setImportNotice(null)}
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      {view === "list" ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <AppointmentsAgenda
            weekStart={weekStart}
            slots={weekSlots}
            isLoading={isLoading}
            onDelete={handleDelete}
            onRelease={handleRelease}
            onConfirm={handleConfirm}
          />
        </div>
      ) : (
        <>
          {view === "day" && (
            <div className="border-b pb-2">
              <WeekStrip
                days={weekDays}
                slots={weekSlots}
                selected={anchor}
                todayKey={now ? toDayKey(now) : null}
                onSelect={setAnchor}
              />
            </div>
          )}
          <div className={cn("transition-opacity", isLoading && "pointer-events-none opacity-60")}>
            <TimeGrid
              days={visibleDays}
              slots={visibleSlots}
              now={now}
              onCreateAt={openCreate}
              onSelectDay={(day) => {
                setAnchor(day);
                setViewChoice("day");
              }}
              onConfirm={handleConfirm}
              onRelease={handleRelease}
              onDelete={handleDelete}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-12 text-xs text-muted-foreground sm:pl-16">
            {(["CONFIRMED", "BOOKED", "AVAILABLE"] as const).map((status) => (
              <span key={status} className="inline-flex items-center gap-2">
                <span aria-hidden className={cn("size-3 rounded-[3px]", STATUS_SWATCH[status])} />
                {STATUS_LABEL[status]}
              </span>
            ))}
            <span className="ml-auto hidden md:inline">Haz clic en un espacio vacío para crear un horario</span>
          </div>
        </>
      )}

      {confirmMutation.error && (
        <p role="alert" className="text-sm text-foreground">
          {confirmMutation.error.message}
        </p>
      )}

      {/* Botón flotante en móvil */}
      <Button
        aria-label="Nuevo horario"
        className="fixed right-4 bottom-24 z-40 size-14 rounded-2xl shadow-lg sm:hidden"
        onClick={() => openCreate()}
      >
        <Plus className="size-6" />
      </Button>

      <CreateSlotDialog
        key={create.key}
        open={create.open}
        onOpenChange={handleCreateOpenChange}
        weekStart={weekStart}
        initialValue={create.initial}
        isPending={createMutation.isPending}
        error={createMutation.error?.message}
        onSubmit={(date) => createMutation.mutate(date)}
      />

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
