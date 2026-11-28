import { randomUUID } from "node:crypto";
import type { ServiceType } from "@/generated/prisma/client";
import { SERVICE_IMAGES_BUCKET, supabase } from "@/lib/supabase";
import {
  createService,
  findServiceById,
  listServices,
  softDeleteService,
  updateService,
  updateServiceImage,
} from "./repository";
import type { CreateServiceInput, UpdateServiceInput } from "./schema";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function extensionFromMimeType(mimeType: string) {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

function storagePathFromPublicUrl(publicUrl: string) {
  const marker = `/object/public/${SERVICE_IMAGES_BUCKET}/`;
  const index = publicUrl.indexOf(marker);
  return index === -1 ? null : publicUrl.slice(index + marker.length);
}

export function toPublicService(service: ServiceType) {
  return {
    idService: service.idService,
    name: service.name,
    description: service.description,
    category: service.category,
    priceCents: service.priceCents,
    durationMinutes: service.durationMinutes,
    isActive: service.isActive,
    imageUrl: service.imageUrl,
    createdAt: service.createdAt,
    updatedAt: service.updatedAt,
    deletedAt: service.deletedAt,
  };
}

export async function getServices() {
  const services = await listServices();
  return services.map(toPublicService);
}

export async function createServiceType(input: CreateServiceInput) {
  const service = await createService(input);
  return { service };
}

export async function updateServiceType(
  idService: string,
  input: UpdateServiceInput
) {
  const existing = await findServiceById(idService);
  if (!existing) {
    return { error: "NOT_FOUND" as const };
  }

  const service = await updateService(idService, input);
  return { service };
}

export async function setServiceImage(idService: string, file: File) {
  const existing = await findServiceById(idService);
  if (!existing) {
    return { error: "NOT_FOUND" as const };
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { error: "INVALID_FILE_TYPE" as const };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "FILE_TOO_LARGE" as const };
  }

  const path = `services/${idService}/${randomUUID()}.${extensionFromMimeType(file.type)}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(SERVICE_IMAGES_BUCKET)
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { error: "UPLOAD_FAILED" as const };
  }

  const { data } = supabase.storage
    .from(SERVICE_IMAGES_BUCKET)
    .getPublicUrl(path);

  const previousPath = existing.imageUrl
    ? storagePathFromPublicUrl(existing.imageUrl)
    : null;

  const service = await updateServiceImage(idService, data.publicUrl);

  if (previousPath) {
    await supabase.storage.from(SERVICE_IMAGES_BUCKET).remove([previousPath]);
  }

  return { service };
}

export async function deleteServiceType(idService: string) {
  const deleted = await softDeleteService(idService);
  if (!deleted) {
    return { error: "NOT_FOUND" as const };
  }
  return { ok: true as const };
}
