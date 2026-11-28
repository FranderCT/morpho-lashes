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

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Reglas de la foto de un servicio, ya optimizada. El máximo queda bajo el límite de 4,5 MB por petición de Vercel. */
export const SERVICE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SERVICE_IMAGE_BYTES = 4 * 1024 * 1024;

/** Categorías sugeridas, en el orden en que se muestran. Se pueden crear otras desde el formulario. */
export const SERVICE_CATEGORIES = ["Extensiones", "Retoques", "Lifting", "Otros"] as const;

function categoryRank(category: string): number {
  const index = SERVICE_CATEGORIES.findIndex((item) => item.toLowerCase() === category.toLowerCase());
  if (index === -1) return SERVICE_CATEGORIES.length - 1.5; // nuevas: antes de «Otros»
  return index;
}

/** Agrupa servicios por categoría (orden sugerido; nuevas al final antes de «Otros») y por nombre. */
export function groupServicesByCategory<T extends { category: string; name: string }>(
  services: T[],
): Array<{ category: string; services: T[] }> {
  const groups = new Map<string, T[]>();
  for (const service of services) {
    const category = service.category?.trim() || "Otros";
    groups.set(category, [...(groups.get(category) ?? []), service]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => categoryRank(a) - categoryRank(b) || a.localeCompare(b, "es"))
    .map(([category, items]) => ({
      category,
      services: items.sort((a, b) => a.name.localeCompare(b.name, "es")),
    }));
}
