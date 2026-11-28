/** Día y hora leídos de la imagen; `date` es el número del día del mes si la imagen lo trae. */
export type RawScheduleItem = { day: string; time: string; date?: number | null };

export type ResolvedScheduleItem = {
  day: string;
  time: string;
  startAt: string;
  isPast: boolean;
};

const DAY_OFFSETS: Record<string, number> = {
  LUNES: 0,
  MARTES: 1,
  MIERCOLES: 2,
  JUEVES: 3,
  VIERNES: 4,
  SABADO: 5,
  DOMINGO: 6,
  // Abreviaturas comunes en historias y flyers.
  LUN: 0,
  MAR: 1,
  MIE: 2,
  JUE: 3,
  VIE: 4,
  SAB: 5,
  DOM: 6,
};

const CANONICAL_DAYS = ["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES", "SABADO", "DOMINGO"];

export function normalizeDay(day: string): string {
  return day
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toUpperCase();
}

/** Lunes de la semana que contiene `date` (medianoche local). */
export function getMondayOfWeek(date: Date): Date {
  const dow = date.getDay(); // 0=domingo..6=sábado
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() + mondayOffset);
  return monday;
}

/** Valida y normaliza los items crudos extraídos de la imagen (día conocido + hora HH:MM). */
export function sanitizeScheduleItems(items: RawScheduleItem[]): RawScheduleItem[] {
  const seen = new Set<string>();
  const result: RawScheduleItem[] = [];
  for (const item of items) {
    const offset = DAY_OFFSETS[normalizeDay(item.day).replace(/\.$/, "")];
    const day = offset === undefined ? "" : CANONICAL_DAYS[offset];
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(item.time.trim());
    if (!day || !timeMatch) continue;
    const hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2]);
    if (hour > 23 || minute > 59) continue;
    const time = `${String(hour).padStart(2, "0")}:${timeMatch[2]}`;
    const key = `${day} ${time}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const date = Number.isInteger(item.date) && item.date! >= 1 && item.date! <= 31 ? item.date! : null;
    result.push({ day, time, date });
  }
  return result;
}

/**
 * Semana (lunes) que mejor calza con lo leído: si la imagen trae números de día, la semana
 * donde más coinciden (desde la actual hasta 5 semanas adelante); si no, la actual, o la
 * siguiente cuando la mayoría de las horas de esta semana ya pasaron.
 */
export function suggestWeekStart(items: RawScheduleItem[], now: Date = new Date()): Date {
  const thisMonday = getMondayOfWeek(now);
  const withDate = items.filter((item) => item.date);
  if (withDate.length) {
    let best = thisMonday;
    let bestScore = -1;
    for (let week = 0; week <= 5; week++) {
      const monday = new Date(thisMonday);
      monday.setDate(thisMonday.getDate() + week * 7);
      let score = 0;
      for (const item of withDate) {
        const target = new Date(monday);
        target.setDate(monday.getDate() + DAY_OFFSETS[normalizeDay(item.day)]);
        if (target.getDate() === item.date) score += 1;
      }
      if (score > bestScore) {
        best = monday;
        bestScore = score;
      }
    }
    if (bestScore > 0) return best;
  }
  const resolved = resolveScheduleForWeek(items, thisMonday, now);
  const pastCount = resolved.filter((item) => item.isPast).length;
  if (resolved.length && pastCount > resolved.length / 2) {
    const next = new Date(thisMonday);
    next.setDate(thisMonday.getDate() + 7);
    return next;
  }
  return thisMonday;
}

/** Resuelve cada item (día+hora) a una fecha concreta dentro de la semana que empieza en `weekStartMonday`. */
export function resolveScheduleForWeek(
  items: RawScheduleItem[],
  weekStartMonday: Date,
  now: Date = new Date()
): ResolvedScheduleItem[] {
  const monday = new Date(weekStartMonday);
  monday.setHours(0, 0, 0, 0);

  const resolved: ResolvedScheduleItem[] = [];

  for (const item of items) {
    const offset = DAY_OFFSETS[normalizeDay(item.day)];
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(item.time.trim());
    if (offset === undefined || !timeMatch) continue;

    const hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2]);
    if (hour > 23 || minute > 59) continue;

    const target = new Date(monday);
    target.setDate(monday.getDate() + offset);
    target.setHours(hour, minute, 0, 0);

    resolved.push({
      day: normalizeDay(item.day),
      time: item.time,
      startAt: target.toISOString(),
      isPast: target.getTime() < now.getTime(),
    });
  }

  return resolved;
}
