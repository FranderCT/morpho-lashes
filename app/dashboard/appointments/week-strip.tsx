"use client";

import { cn } from "@/lib/utils";
import { STATUS_DOT, toDayKey } from "./calendar-utils";
import type { AppointmentSlot } from "./types";

const WEEKDAY = new Intl.DateTimeFormat("es-CR", { weekday: "short" });

/** Tira de 7 días (vista Día): número del día y un punto por horario. */
export function WeekStrip({
  days,
  slots,
  selected,
  todayKey,
  onSelect,
}: {
  days: Date[];
  slots: AppointmentSlot[];
  selected: Date;
  todayKey: string | null;
  onSelect: (day: Date) => void;
}) {
  const selectedKey = toDayKey(selected);
  return (
    <div role="tablist" aria-label="Días de la semana" className="grid grid-cols-7 gap-1">
      {days.map((day) => {
        const key = toDayKey(day);
        const isSelected = key === selectedKey;
        const isToday = key === todayKey;
        const isPast = todayKey !== null && key < todayKey;
        const daySlots = slots
          .filter((slot) => toDayKey(new Date(slot.startAt)) === key)
          .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
          .slice(0, 4);
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(day)}
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors hover:bg-muted/70"
          >
            <span className={cn("text-[11px] font-medium capitalize", isToday ? "font-bold text-foreground" : "text-muted-foreground")}>
              {WEEKDAY.format(day).replace(".", "")}
            </span>
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full text-base tabular-nums",
                isSelected
                  ? "bg-primary font-medium text-primary-foreground"
                  : isToday
                    ? "font-bold text-foreground"
                    : isPast
                      ? "text-muted-foreground"
                      : "text-foreground",
              )}
            >
              {day.getDate()}
            </span>
            <span className="flex h-1.5 items-center gap-1">
              {daySlots.map((slot) => (
                <span key={slot.idSlot} className={cn("size-1.5 rounded-full", STATUS_DOT[slot.status])} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
