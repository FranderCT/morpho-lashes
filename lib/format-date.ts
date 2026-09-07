/** Costa Rica — keep SSR and client formatting identical. */
export const APP_TIME_ZONE = "America/Costa_Rica";
export const APP_LOCALE = "es-CR";

export const dayFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: "long",
  timeZone: APP_TIME_ZONE,
});

export const shortDateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: "numeric",
  month: "short",
  timeZone: APP_TIME_ZONE,
});

export const longDateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: APP_TIME_ZONE,
});

export const fullDateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: APP_TIME_ZONE,
});

export const timeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: APP_TIME_ZONE,
});

export function formatWeekRange(weekStart: Date): string {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  return `${shortDateFormatter.format(weekStart)} – ${shortDateFormatter.format(weekEnd)}`;
}
