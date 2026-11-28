import { colonesToCents, readServiceResponse, type Service, type ServiceFormValues } from "./types";

export async function saveService({
  service,
  values,
}: {
  service: Service | null;
  values: ServiceFormValues;
}): Promise<{ service: Service }> {
  let priceCents: number;
  try {
    priceCents = colonesToCents(values.priceColones);
  } catch {
    throw new Error("Revisa el precio e inténtalo de nuevo.");
  }

  const durationMinutes = Number.parseInt(values.durationMinutes, 10);
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1) {
    throw new Error("Revisa el tiempo estimado e inténtalo de nuevo.");
  }

  const payload = {
    name: values.name,
    description: values.description,
    category: values.category.trim() || "Otros",
    priceCents,
    durationMinutes,
    isActive: values.isActive,
  };

  const response = await fetch(
    service ? `/api/services/${service.idService}` : "/api/services",
    {
      method: service ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  const saved = await readServiceResponse<{ service: Service }>(
    response,
    service ? "No se pudo actualizar el servicio." : "No se pudo crear el servicio."
  );

  if (!values.imageFile) {
    return saved;
  }

  const imageFormData = new FormData();
  imageFormData.set("image", values.imageFile);

  const imageResponse = await fetch(
    `/api/services/${saved.service.idService}/image`,
    { method: "POST", body: imageFormData }
  );

  return readServiceResponse<{ service: Service }>(
    imageResponse,
    "El servicio se guardó, pero no se pudo subir la imagen."
  );
}
