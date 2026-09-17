"use client";

import {
  CalendarDays,
  CheckCircle2,
  MoreHorizontal,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dayFormatter,
  shortDateFormatter,
  timeFormatter,
} from "@/lib/format-date";
import { addDays, type AppointmentSlot } from "./types";

type AppointmentsAgendaProps = {
  weekStart: Date;
  slots: AppointmentSlot[];
  isLoading: boolean;
  onDelete: (slot: AppointmentSlot) => void;
  onRelease: (slot: AppointmentSlot) => void;
  onConfirm: (slot: AppointmentSlot) => void;
};

type DayGroup = {
  key: string;
  date: Date;
  slots: AppointmentSlot[];
};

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

  for (const slot of slots) {
    const day = byKey.get(toDayKey(new Date(slot.startAt)));
    if (day) day.slots.push(slot);
  }

  for (const day of days) {
    day.slots.sort(
      (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
    );
  }

  return days;
}

const STATUS_STYLES = {
  AVAILABLE: {
    card: "bg-teal-50",
    badge: "bg-teal-700",
    label: "Libre",
  },
  BOOKED: {
    card: "bg-[#a9835a]/12",
    badge: "bg-[#a9835a]",
    label: "Reservada",
  },
  CONFIRMED: {
    card: "bg-emerald-50",
    badge: "bg-emerald-600",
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

  return (
    <div
      className={`flex min-w-[11rem] flex-1 flex-col gap-2 rounded-xl px-3.5 py-3 sm:max-w-[15rem] sm:flex-none ${styles.card}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums tracking-tight text-foreground">
          {timeFormatter.format(new Date(slot.startAt))}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 shrink-0 text-muted-foreground hover:bg-black/5"
                aria-label="Acciones del horario"
              />
            }
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuGroup>
              {slot.status === "BOOKED" ? (
                <DropdownMenuItem onClick={() => onConfirm(slot)}>
                  <CheckCircle2 className="size-4" />
                  Confirmar cita
                </DropdownMenuItem>
              ) : null}
              {hasCustomer ? (
                <DropdownMenuItem onClick={() => onRelease(slot)}>
                  <RotateCcw className="size-4" />
                  Liberar reserva
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onDelete(slot)}
              >
                <Trash2 className="size-4" />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Badge className={`w-fit border-transparent text-white ${styles.badge}`}>
        {styles.label}
      </Badge>

      {hasCustomer ? (
        <div className="min-w-0 text-sm">
          <p className="truncate font-medium text-foreground">
            {slot.customerName}
          </p>
          {slot.service ? (
            <p className="truncate text-xs text-foreground/80">
              {slot.service.name}
            </p>
          ) : null}
          {slot.customerEmail ? (
            <p className="truncate text-xs text-[#8a6a45]">
              {slot.customerEmail}
            </p>
          ) : null}
          {slot.customerPhone ? (
            <p className="truncate text-xs text-[#8a6a45]">
              {slot.customerPhone}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-teal-800/70">Disponible para reservar</p>
      )}
    </div>
  );
}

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
      <div className="flex flex-col divide-y">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={`agenda-skeleton-${index}`}
            className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start"
          >
            <div className="w-28 shrink-0 space-y-1.5">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="flex flex-1 flex-wrap gap-2">
              <Skeleton className="h-24 w-40 rounded-xl" />
              <Skeleton className="h-24 w-40 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const days = buildWeekAgenda(weekStart, slots);
  const hasAnySlot = slots.length > 0;

  if (!hasAnySlot) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted">
          <CalendarDays className="size-7 text-muted-foreground/30" />
        </div>
        <p className="text-sm font-medium">No hay horarios en esta semana</p>
        <p className="text-xs text-muted-foreground">
          Usa &ldquo;Nuevo horario&rdquo; o navega a otra semana
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y">
      {days.map((day) => (
        <section
          key={day.key}
          className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-6"
        >
          <header className="w-28 shrink-0 pt-0.5">
            <p className="text-sm font-semibold capitalize text-foreground">
              {dayFormatter.format(day.date)}
            </p>
            <p className="text-xs text-muted-foreground">
              {shortDateFormatter.format(day.date)}
            </p>
            {day.slots.length > 0 ? (
              <p className="mt-1 text-[11px] text-muted-foreground">
                {day.slots.length} horario
                {day.slots.length === 1 ? "" : "s"}
              </p>
            ) : null}
          </header>

          {day.slots.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground/70">Sin horarios</p>
          ) : (
            <div className="flex flex-1 flex-wrap gap-2">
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
      ))}
    </div>
  );
}
