import { dayFormatter, shortDateFormatter, timeFormatter } from "@/lib/format-date";

export type PublicSlot = { idSlot: string; startAt: string };

export async function fetchAvailableSlots(): Promise<PublicSlot[]> {
  const response = await fetch("/api/public/appointments");
  if (!response.ok) throw new Error("No se pudieron cargar los horarios.");
  const data = await response.json();
  return data.slots;
}

export type PublicService = {
  idService: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};

export async function fetchActiveServices(): Promise<PublicService[]> {
  const response = await fetch("/api/public/services");
  if (!response.ok) throw new Error("No se pudieron cargar los servicios.");
  const data = await response.json();
  return data.services;
}

/** Conserva el servicio elegido al pasar entre las páginas de reserva. */
export function serviceQuery(idService: string | null) {
  return idService ? `?servicio=${encodeURIComponent(idService)}` : "";
}

export function formatSlot(startAt: string | Date) {
  const date = new Date(startAt);
  return `${dayFormatter.format(date)} ${shortDateFormatter.format(date)}, ${timeFormatter.format(date)}`;
}
