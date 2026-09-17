export function formatPriceCents(priceCents: number): string {
  return new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    maximumFractionDigits: 0,
  }).format(priceCents / 100);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return hours === 1 ? "1 h" : `${hours} h`;
  return `${hours} h ${rest} min`;
}

export function colonesToCents(colones: string): number {
  const value = Number(colones);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Precio inválido");
  }
  return value * 100;
}
