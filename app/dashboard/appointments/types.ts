export type AppointmentService = {
  idService: string;
  name: string;
  priceCents: number;
  durationMinutes: number;
};

export type AppointmentSlot = {
  idSlot: string;
  startAt: string;
  status: "AVAILABLE" | "BOOKED" | "CONFIRMED";
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  notes: string | null;
  idService: string | null;
  service: AppointmentService | null;
};

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export async function fetchAppointmentSlots(): Promise<AppointmentSlot[]> {
  const response = await fetch("/api/appointments");
  if (!response.ok) throw new Error("No se pudieron cargar las citas.");
  const data = await response.json();
  return data.slots;
}
