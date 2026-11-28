export type Service = {
  idService: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  durationMinutes: number;
  isActive: boolean;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type ServiceFormValues = {
  name: string;
  description: string;
  category: string;
  /** Precio en colones (dígitos, UI); se convierte a céntimos al guardar */
  priceColones: string;
  durationMinutes: string;
  isActive: boolean;
  imageFile: File | null;
};

export const errorMessages: Record<string, string> = {
  INVALID_INPUT: "Revisa los datos ingresados e inténtalo de nuevo.",
  NOT_FOUND: "El servicio ya no existe o fue eliminado.",
  UNAUTHORIZED: "Tu sesión expiró. Vuelve a iniciar sesión.",
  INVALID_FILE_TYPE: "No se pudo leer esa imagen. Prueba con una foto JPG o PNG.",
  FILE_TOO_LARGE: "La imagen sigue pesando más de 4 MB. Prueba con otra.",
  UPLOAD_FAILED: "No se pudo subir la imagen. Inténtalo de nuevo.",
};

export {
  colonesToCents,
  formatDuration,
  formatPriceCents,
} from "@/lib/format-service";

export async function readServiceResponse<T>(
  response: Response,
  fallbackMessage: string
): Promise<T> {
  const body = (await response.json().catch(() => null)) as
    | ({ error?: string } & T)
    | null;

  if (!response.ok) {
    throw new Error(
      (body?.error && errorMessages[body.error]) ?? fallbackMessage
    );
  }

  return body as T;
}

export async function fetchServices(): Promise<Service[]> {
  const response = await fetch("/api/services");
  const data = await readServiceResponse<{ services: Service[] }>(
    response,
    "No se pudieron cargar los servicios."
  );
  return data.services;
}
