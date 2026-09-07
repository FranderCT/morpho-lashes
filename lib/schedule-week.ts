export type RawScheduleItem = { day: string; time: string };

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
};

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
  return items.filter((item) => {
    const offset = DAY_OFFSETS[normalizeDay(item.day)];
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(item.time.trim());
    if (offset === undefined || !timeMatch) return false;
    const hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2]);
    return hour <= 23 && minute <= 59;
  });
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
