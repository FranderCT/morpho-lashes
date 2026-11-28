"use client";

import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { HOUR_PX, hourLabel, hourRange, hoursOf, layoutDay, toDayKey } from "./calendar-utils";
import { SlotEvent } from "./slot-event";
import type { AppointmentSlot } from "./types";

const WEEKDAY = new Intl.DateTimeFormat("es-CR", { weekday: "short" });

type TimeGridProps = {
  days: Date[];
  slots: AppointmentSlot[];
  now: Date | null;
  onCreateAt: (date: Date) => void;
  onSelectDay: (day: Date) => void;
  onConfirm: (slot: AppointmentSlot) => void;
  onRelease: (slot: AppointmentSlot) => void;
  onDelete: (slot: AppointmentSlot) => void;
};

/** Grilla de horas con columnas por día, como la vista Semana/Día de Google Calendar. */
export function TimeGrid({ days, slots, now, onCreateAt, onSelectDay, onConfirm, onRelease, onDelete }: TimeGridProps) {
  const [startHour, endHour] = hourRange(slots);
  const height = (endHour - startHour) * HOUR_PX;
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, index) => startHour + index);
  const wide = days.length === 1;
  const todayKey = now ? toDayKey(now) : null;
  const columns = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };

  const byDay = useMemo(() => {
    const map = new Map<string, AppointmentSlot[]>();
    for (const slot of slots) {
      const key = toDayKey(new Date(slot.startAt));
      map.set(key, [...(map.get(key) ?? []), slot]);
    }
    return map;
  }, [slots]);

  const nowTop = now ? (hoursOf(now) - startHour) * HOUR_PX : -1;
  const scrollRef = useRef<HTMLDivElement>(null);

  // Como Google Calendar: abre mostrando el inicio de la jornada (8 a. m.), no la madrugada.
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = Math.max(0, (8 - startHour) * HOUR_PX - 8);
  }, [startHour]);
  const showNow = nowTop >= 0 && nowTop <= height;

  function handleColumnClick(event: React.MouseEvent<HTMLDivElement>, day: Date) {
    const offset = event.clientY - event.currentTarget.getBoundingClientRect().top;
    const minutes = Math.floor((startHour * 60 + (offset / HOUR_PX) * 60) / 30) * 30;
    const date = new Date(day);
    date.setHours(0, minutes, 0, 0);
    if (now && date.getTime() < now.getTime()) return;
    onCreateAt(date);
  }

  return (
    <div ref={scrollRef} className="max-h-[calc(100dvh-11rem)] overflow-y-auto overscroll-contain">
      {/* Encabezado de días (fijo al hacer scroll); en vista Día lo reemplaza la tira de días */}
      <div className={cn("sticky top-0 z-40 flex border-b bg-background", wide && "hidden")}>
        <div className="flex w-12 shrink-0 items-end justify-end pr-2 pb-2 text-[10px] text-muted-foreground sm:w-16 sm:pr-3">
          GMT-06
        </div>
        <div className="grid flex-1" style={columns}>
          {days.map((day) => {
            const key = toDayKey(day);
            const isToday = key === todayKey;
            const isPast = todayKey !== null && key < todayKey;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectDay(day)}
                disabled={wide}
                className="group flex flex-col items-center gap-1 pb-3 disabled:cursor-default"
              >
                <span
                  className={cn(
                    "text-[11px] font-medium tracking-wide uppercase",
                    isToday ? "font-bold text-foreground" : "text-muted-foreground",
                  )}
                >
                  {WEEKDAY.format(day).replace(".", "")}
                </span>
                <span
                  className={cn(
                    "flex size-11 items-center justify-center rounded-full text-2xl tabular-nums transition-colors",
                    isToday
                      ? "bg-primary text-primary-foreground"
                      : cn(isPast ? "text-muted-foreground" : "text-foreground", !wide && "group-hover:bg-muted"),
                  )}
                >
                  {day.getDate()}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cuerpo */}
      <div className="flex">
        <div className="relative w-12 shrink-0 sm:w-16" style={{ height }}>
          {hours.slice(1, -1).map((hour) => (
            <span
              key={hour}
              className="absolute right-2 -translate-y-1/2 text-[10.5px] whitespace-nowrap text-muted-foreground sm:right-3"
              style={{ top: (hour - startHour) * HOUR_PX }}
            >
              {hourLabel(hour)}
            </span>
          ))}
        </div>
        <div className="relative grid flex-1 border-r" style={{ ...columns, height }}>
          {hours.slice(1, -1).map((hour) => (
            <div
              key={hour}
              aria-hidden
              className="pointer-events-none absolute inset-x-0 border-t"
              style={{ top: (hour - startHour) * HOUR_PX }}
            />
          ))}
          {days.map((day) => {
            const key = toDayKey(day);
            const isToday = key === todayKey;
            return (
              <div
                key={key}
                className="relative cursor-pointer border-l"
                onClick={(event) => handleColumnClick(event, day)}
              >
                {layoutDay(byDay.get(key) ?? [], startHour).map((item) => (
                  <SlotEvent
                    key={item.slot.idSlot}
                    item={item}
                    wide={wide}
                    past={!!now && item.end.getTime() <= now.getTime()}
                    onConfirm={onConfirm}
                    onRelease={onRelease}
                    onDelete={onDelete}
                  />
                ))}
                {isToday && showNow && (
                  <div aria-hidden className="pointer-events-none absolute inset-x-0 z-30" style={{ top: nowTop }}>
                    <div className="absolute -top-[5px] -left-[6px] size-3 rounded-full bg-[#EA4335]" />
                    <div className="h-0.5 -translate-y-px bg-[#EA4335]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
