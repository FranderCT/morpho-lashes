import { dayFormatter, shortDateFormatter, timeFormatter } from "@/lib/format-date";

export type PublicSlot = { idSlot: string; startAt: string };

export async function fetchAvailableSlots(): Promise<PublicSlot[]> {
  const response = await fetch("/api/public/appointments");
  if (!response.ok) throw new Error("No se pudieron cargar los horarios.");
  const data = await response.json();
  return data.slots;
}

export function formatSlot(startAt: string | Date) {
  const date = new Date(startAt);
  return `${dayFormatter.format(date)} ${shortDateFormatter.format(date)}, ${timeFormatter.format(date)}`;
}
