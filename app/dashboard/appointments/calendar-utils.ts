import { timeFormatter } from "@/lib/format-date";
import type { AppointmentDateTimeValue } from "@/lib/appointment-datetime";
import type { AppointmentSlot } from "./types";

/** Alto de una hora en la grilla (px). */
export const HOUR_PX = 56;
/** Rango mínimo visible; se amplía si hay horarios fuera. */
const DEFAULT_START_HOUR = 8;
const DEFAULT_END_HOUR = 18;
/** Un horario libre no tiene servicio: se dibuja de una hora. */
const DEFAULT_SLOT_MINUTES = 60;

export type CalendarView = "day" | "week" | "list";

export const STATUS_LABEL: Record<AppointmentSlot["status"], string> = {
  AVAILABLE: "Libre",
  BOOKED: "Por confirmar",
  CONFIRMED: "Confirmada",
};

/** Muestra de color por estado (leyenda, popover, puntos). */
export const STATUS_SWATCH: Record<AppointmentSlot["status"], string> = {
  CONFIRMED: "bg-primary",
  BOOKED: "border-2 border-primary bg-primary/15",
  AVAILABLE: "border-2 border-dashed border-muted-foreground/50",
};

export const STATUS_DOT: Record<AppointmentSlot["status"], string> = {
  CONFIRMED: "bg-primary",
  BOOKED: "bg-primary/40",
  AVAILABLE: "bg-muted-foreground/30",
};

export function toDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60;
}

export function slotDurationMinutes(slot: AppointmentSlot): number {
  return slot.service?.durationMinutes ?? DEFAULT_SLOT_MINUTES;
}

export function slotEnd(slot: AppointmentSlot): Date {
  return new Date(new Date(slot.startAt).getTime() + slotDurationMinutes(slot) * 60_000);
}

/** Horas visibles: 8 a. m.–6 p. m., ampliado para que entren todos los horarios. */
export function hourRange(slots: AppointmentSlot[]): [number, number] {
  let start = DEFAULT_START_HOUR;
  let end = DEFAULT_END_HOUR;
  for (const slot of slots) {
    const from = hoursOf(new Date(slot.startAt));
    start = Math.min(start, Math.floor(from));
    end = Math.max(end, Math.ceil(from + slotDurationMinutes(slot) / 60));
  }
  return [Math.max(0, start), Math.min(24, end)];
}

export function hourLabel(hour: number): string {
  const period = hour < 12 || hour === 24 ? "a. m." : "p. m.";
  return `${hour % 12 || 12} ${period}`;
}

const PERIOD_SUFFIX = /\s*[ap]\.\s*m\.$/i;

/** «9:00 – 11:00 a. m.» o «11:30 a. m. – 12:30 p. m.». */
export function formatTimeRange(start: Date, end: Date): string {
  const samePeriod = start.getHours() < 12 === end.getHours() < 12;
  const from = timeFormatter.format(start);
  return `${samePeriod ? from.replace(PERIOD_SUFFIX, "") : from} – ${timeFormatter.format(end)}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

const monthFormatter = new Intl.DateTimeFormat("es-CR", { month: "long" });
const monthShortFormatter = new Intl.DateTimeFormat("es-CR", { month: "short" });

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Título de la barra: «Noviembre de 2026», «Nov – dic 2026» o «Dic 2026 – ene 2027». */
export function formatPeriodTitle(days: Date[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) {
    return capitalize(`${monthFormatter.format(first)} de ${first.getFullYear()}`);
  }
  const from = monthShortFormatter.format(first).replace(".", "");
  const to = monthShortFormatter.format(last).replace(".", "");
  if (first.getFullYear() === last.getFullYear()) return capitalize(`${from} – ${to} ${last.getFullYear()}`);
  return capitalize(`${from} ${first.getFullYear()} – ${to} ${last.getFullYear()}`);
}

/** Valor inicial del diálogo «Nuevo horario» a partir de una fecha. */
export function toDateTimeValue(date: Date): AppointmentDateTimeValue {
  const hours = date.getHours();
  return {
    date: toDayKey(date),
    hour: String(hours % 12 || 12),
    minute: String(date.getMinutes()).padStart(2, "0"),
    period: hours < 12 ? "AM" : "PM",
  };
}

export type PositionedSlot = {
  slot: AppointmentSlot;
  start: Date;
  end: Date;
  top: number;
  height: number;
  /** Columna dentro de un grupo de horarios que se traslapan. */
  col: number;
  cols: number;
};

/** Ubica los horarios de un día; los que se traslapan se reparten en columnas (como Google Calendar). */
export function layoutDay(slots: AppointmentSlot[], startHour: number): PositionedSlot[] {
  const items = slots
    .map((slot) => ({ slot, start: new Date(slot.startAt), end: slotEnd(slot) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());

  const result: PositionedSlot[] = [];
  let cluster: PositionedSlot[] = [];
  let columns: number[] = [];
  let clusterEnd = 0;

  const flush = () => {
    for (const item of cluster) item.cols = columns.length;
    result.push(...cluster);
    cluster = [];
    columns = [];
    clusterEnd = 0;
  };

  for (const item of items) {
    const from = item.start.getTime();
    const to = item.end.getTime();
    if (cluster.length && from >= clusterEnd) flush();
    let col = columns.findIndex((columnEnd) => columnEnd <= from);
    if (col === -1) {
      col = columns.length;
      columns.push(to);
    } else {
      columns[col] = to;
    }
    clusterEnd = Math.max(clusterEnd, to);
    cluster.push({
      ...item,
      top: (hoursOf(item.start) - startHour) * HOUR_PX,
      height: Math.max((slotDurationMinutes(item.slot) / 60) * HOUR_PX, 22),
      col,
      cols: 1,
    });
  }
  flush();
  return result;
}
