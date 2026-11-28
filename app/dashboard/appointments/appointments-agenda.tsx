"use client";

import { CalendarDays, CheckCircle2, Mail, Phone, RotateCcw, Trash2 } from "lucide-react";
import { RowActions, type RowAction } from "@/components/row-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { shortDateFormatter, timeFormatter } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { addDays, type AppointmentSlot } from "./types";

type AppointmentsAgendaProps = {
  weekStart: Date;
  slots: AppointmentSlot[];
  isLoading: boolean;
  onDelete: (slot: AppointmentSlot) => void;
  onRelease: (slot: AppointmentSlot) => void;
  onConfirm: (slot: AppointmentSlot) => void;
};

type DayGroup = { key: string; date: Date; slots: AppointmentSlot[] };

const WEEKDAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function toDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildWeekAgenda(weekStart: Date, slots: AppointmentSlot[]): DayGroup[] {
  const days: DayGroup[] = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    return { key: toDayKey(date), date, slots: [] };
  });
  const byKey = new Map(days.map((day) => [day.key, day]));
  for (const slot of slots) byKey.get(toDayKey(new Date(slot.startAt)))?.slots.push(slot);
  for (const day of days) {
    day.slots.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }
  return days;
}

/** Estado: tarjeta + punto de color + etiqueta (estilo Google, como «● Activa»). */
export const STATUS_STYLES = {
  AVAILABLE: {
    card: "border-dashed bg-card",
    dot: "bg-muted-foreground/40",
    label: "Libre",
  },
  BOOKED: {
    card: "border-primary bg-card",
    dot: "bg-primary/40",
    label: "Por confirmar",
  },
  CONFIRMED: {
    card: "border-primary bg-background",
    dot: "bg-primary",
    label: "Confirmada",
  },
} as const;

function AgendaSlotCard({
  slot,
  onDelete,
  onRelease,
  onConfirm,
}: {
  slot: AppointmentSlot;
  onDelete: (slot: AppointmentSlot) => void;
  onRelease: (slot: AppointmentSlot) => void;
  onConfirm: (slot: AppointmentSlot) => void;
}) {
  const hasCustomer = slot.status === "BOOKED" || slot.status === "CONFIRMED";
  const styles = STATUS_STYLES[slot.status];

  const actions: RowAction[] = [];
  if (slot.status === "BOOKED") actions.push({ label: "Confirmar cita", icon: CheckCircle2, onClick: () => onConfirm(slot) });
  if (hasCustomer) actions.push({ label: "Liberar reserva", icon: RotateCcw, onClick: () => onRelease(slot) });
  actions.push({ label: "Eliminar", icon: Trash2, destructive: true, onClick: () => onDelete(slot) });

  return (
    <div
      className={cn(
        "flex min-w-[13rem] flex-1 flex-col gap-2 rounded-xl border py-3 pr-1.5 pl-4 sm:max-w-[16rem] sm:flex-none",
        styles.card,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-base font-medium tabular-nums">{timeFormatter.format(new Date(slot.startAt))}</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span aria-hidden className={cn("size-2 rounded-full", styles.dot)} />
            {styles.label}
          </span>
        </div>
        <RowActions actions={actions} variant="kebab" />
      </div>

      {hasCustomer ? (
        <div className="flex min-w-0 flex-col gap-1 border-t border-foreground/5 pt-2 pr-2.5 text-sm">
          <p className="truncate font-medium">{slot.customerName}</p>
          {slot.service && <p className="truncate text-xs text-muted-foreground">{slot.service.name}</p>}
          {slot.customerPhone && (
            <a
              href={`https://wa.me/${slot.customerPhone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 items-center gap-1.5 text-xs text-foreground hover:underline"
            >
              <Phone className="size-3 shrink-0" />
              <span className="truncate">{slot.customerPhone}</span>
            </a>
          )}
          {slot.customerEmail && (
            <a
              href={`mailto:${slot.customerEmail}`}
              className="inline-flex min-w-0 items-center gap-1.5 text-xs text-foreground hover:underline"
            >
              <Mail className="size-3 shrink-0" />
              <span className="truncate">{slot.customerEmail}</span>
            </a>
          )}
          {slot.notes && (
            <p className="text-xs break-words whitespace-pre-wrap text-muted-foreground">Notas: {slot.notes}</p>
          )}
        </div>
      ) : (
        <p className="pr-2.5 text-xs text-muted-foreground">Disponible para reservar</p>
      )}
    </div>
  );
}

/** Agenda semanal en tarjeta con borde: un renglón por día, estilo calendario de Google. */
export function AppointmentsAgenda({
  weekStart,
  slots,
  isLoading,
  onDelete,
  onRelease,
  onConfirm,
}: AppointmentsAgendaProps) {
  if (isLoading) {
    return (
      <div className="divide-y">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-start gap-6 px-6 py-5">
            <div className="flex w-14 flex-col items-center gap-1.5">
              <Skeleton className="h-3 w-8" />
              <Skeleton className="size-10 rounded-full" />
            </div>
            <div className="flex flex-1 flex-wrap gap-2">
              <Skeleton className="h-20 w-52 rounded-xl" />
              <Skeleton className="h-20 w-52 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <div className="flex size-14 items-center justify-center rounded-full border">
          <CalendarDays className="size-7 text-muted-foreground/40" />
        </div>
        <p className="text-sm font-medium">No hay horarios en esta semana</p>
        <p className="text-xs text-muted-foreground">Usa «Nuevo horario» o navega a otra semana</p>
      </div>
    );
  }

  const todayKey = toDayKey(new Date());

  return (
    <div className="divide-y">
      {buildWeekAgenda(weekStart, slots).map((day, index) => {
        const isToday = day.key === todayKey;
        const isPast = day.key < todayKey;
        return (
          <section
            key={day.key}
            aria-label={shortDateFormatter.format(day.date)}
            className={cn("flex items-start gap-4 px-4 py-4 sm:gap-6 sm:px-6")}
          >
            <header className="flex w-12 shrink-0 flex-col items-center gap-1 sm:w-14">
              <span
                className={cn(
                  "text-[11px] font-medium tracking-wide uppercase",
                  isToday ? "font-bold text-foreground" : "text-muted-foreground",
                )}
              >
                {WEEKDAY_SHORT[index]}
              </span>
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-full text-xl tabular-nums",
                  isToday ? "bg-primary text-primary-foreground" : isPast ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {day.date.getDate()}
              </span>
            </header>

            {day.slots.length === 0 ? (
              <p className="pt-6 text-sm text-foreground">Sin horarios</p>
            ) : (
              <div className="flex flex-1 flex-wrap items-start gap-2 pt-1">
                {day.slots.map((slot) => (
                  <AgendaSlotCard
                    key={slot.idSlot}
                    slot={slot}
                    onDelete={onDelete}
                    onRelease={onRelease}
                    onConfirm={onConfirm}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
