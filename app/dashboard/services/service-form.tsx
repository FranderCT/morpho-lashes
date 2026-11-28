"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FormCard,
  FormCardActions,
  FormSection,
  OutlinedTextareaField,
  OutlinedTextField,
  RadioListField,
} from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatFileSize, MAX_SERVICE_IMAGE_BYTES, SERVICE_CATEGORIES } from "@/lib/format-service";
import { optimizeImage, type CropArea } from "@/lib/optimize-image";
import { cn } from "@/lib/utils";
import { CropDialog } from "./crop-dialog";
import { saveService } from "./save-service";
import { errorMessages, fetchServices, type Service, type ServiceFormValues } from "./types";

const VISIBILITY_OPTIONS = [
  { value: "visible", label: "Visible", description: "Las clientas lo pueden elegir al reservar." },
  { value: "hidden", label: "Oculto", description: "No aparece en la página de reservas." },
];

const formatColones = (digits: string) => (digits ? new Intl.NumberFormat("es-CR").format(Number(digits)) : "");
const parseDigits = (text: string) => text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");

function initialValues(service: Service | null): ServiceFormValues {
  return {
    name: service?.name ?? "",
    description: service?.description ?? "",
    category: service?.category ?? "",
    priceColones: service ? String(Math.round(service.priceCents / 100)) : "",
    durationMinutes: service ? String(service.durationMinutes) : "60",
    isActive: service?.isActive ?? true,
    imageFile: null,
  };
}

type Errors = Partial<Record<"name" | "description" | "category" | "priceColones" | "durationMinutes", string>>;

/** Formulario de servicio estilo Google: tarjeta por secciones, igual que el de usuarios. */
export function ServiceForm({ service }: { service: Service | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState(() => initialValues(service));
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof ServiceFormValues>(key: K, value: ServiceFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const objectUrl = useMemo(
    () => (values.imageFile ? URL.createObjectURL(values.imageFile) : null),
    [values.imageFile],
  );
  useEffect(() => () => void (objectUrl && URL.revokeObjectURL(objectUrl)), [objectUrl]);
  const previewUrl = objectUrl ?? service?.imageUrl ?? null;

  // Foto original elegida: se conserva para poder volver a encuadrarla antes de guardar.
  const [source, setSource] = useState<File | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [unreadable, setUnreadable] = useState(false);
  const sourceUrl = useMemo(() => (source ? URL.createObjectURL(source) : null), [source]);
  useEffect(() => () => void (sourceUrl && URL.revokeObjectURL(sourceUrl)), [sourceUrl]);

  // Sugerencias: las de siempre + las que ya se usan en otros servicios.
  const { data: allServices } = useQuery({ queryKey: ["services"], queryFn: fetchServices });
  const categorySuggestions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of [...SERVICE_CATEGORIES, ...(allServices ?? []).map((s) => s.category)]) {
      const key = item.trim().toLowerCase();
      if (key && !seen.has(key)) seen.set(key, item.trim());
    }
    return [...seen.values()];
  }, [allServices]);

  const save = useMutation({
    mutationFn: () => saveService({ service, values }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["services"] });
      router.push("/dashboard/services");
    },
  });

  // Se recorta y optimiza antes de guardar: si la foto no sirve, se avisa de una vez.
  const optimize = useMutation({
    mutationFn: async ({ file, area }: { file: File; area: CropArea }) => {
      const optimized = await optimizeImage(file, area).catch(() => {
        throw new Error(errorMessages.INVALID_FILE_TYPE);
      });
      if (optimized.size > MAX_SERVICE_IMAGE_BYTES) throw new Error(errorMessages.FILE_TOO_LARGE);
      return optimized;
    },
    onSuccess: (file) => {
      set("imageFile", file);
      setCropOpen(false);
    },
  });
  const isBusy = save.isPending || optimize.isPending;

  function handleSubmit() {
    const next: Errors = {};
    if (values.name.trim().length < 2) next.name = "Mínimo 2 caracteres";
    if (values.description.trim().length < 2) next.description = "Describe el servicio";
    if (values.category.trim().length < 2) next.category = "Elige o escribe una categoría";
    if (!values.priceColones) next.priceColones = "Ingresa el precio";
    const minutes = Number.parseInt(values.durationMinutes, 10);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) next.durationMinutes = "Entre 1 y 1440 minutos";
    setErrors(next);
    if (Object.keys(next).length === 0 && !optimize.isPending) save.mutate();
  }

  return (
    <>
      <FormCard onSubmit={handleSubmit}>
        <FormSection id="service-basic" title="Información básica">
          <OutlinedTextField
            label="Nombre"
            required
            maxLength={80}
            value={values.name}
            onChange={(v) => set("name", v)}
            error={errors.name}
            disabled={save.isPending}
          />
          <OutlinedTextareaField
            label="Descripción"
            required
            maxLength={500}
            rows={3}
            value={values.description}
            onChange={(v) => set("description", v)}
            error={errors.description}
            description={`${values.description.length}/500`}
            disabled={save.isPending}
          />
          <div className="flex flex-col gap-3">
            <OutlinedTextField
              label="Categoría"
              required
              maxLength={40}
              value={values.category}
              onChange={(v) => set("category", v)}
              error={errors.category}
              description="Agrupa el servicio en la página de reservas. Elige una o escribe una nueva."
              disabled={save.isPending}
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Categorías sugeridas">
              {categorySuggestions.map((category) => {
                const selected = values.category.trim().toLowerCase() === category.toLowerCase();
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selected}
                    disabled={save.isPending}
                    onClick={() => set("category", category)}
                    className={cn(
                      "h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors",
                      selected ? "bg-primary text-primary-foreground" : "border bg-background text-foreground hover:bg-muted",
                    )}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </FormSection>

        <FormSection id="service-price" title="Precio y tiempo">
          <div className="grid gap-4 sm:grid-cols-2">
            <OutlinedTextField
              label="Precio"
              required
              inputMode="numeric"
              start="₡"
              value={values.priceColones}
              format={formatColones}
              parse={parseDigits}
              onChange={(v) => set("priceColones", v)}
              error={errors.priceColones}
              description="En colones, p. ej. 45 000"
              disabled={save.isPending}
            />
            <OutlinedTextField
              label="Tiempo estimado (min)"
              required
              inputMode="numeric"
              value={values.durationMinutes}
              parse={parseDigits}
              onChange={(v) => set("durationMinutes", v)}
              error={errors.durationMinutes}
              description="Solo informativo para la clienta"
              disabled={save.isPending}
            />
          </div>
        </FormSection>

        <FormSection id="service-image" title="Imagen" note="Del peso que sea: se optimiza sola antes de subir.">
          <div className="flex items-center gap-4 md:pt-2">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="" className="aspect-4/3 w-28 shrink-0 rounded-xl border object-cover" />
            ) : (
              <div className="flex aspect-4/3 w-28 shrink-0 items-center justify-center rounded-xl border text-muted-foreground">
                <ImagePlus className="size-6" />
              </div>
            )}
            <div className="flex flex-col gap-1">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-full px-5"
                disabled={isBusy}
                onClick={() => fileRef.current?.click()}
              >
                {previewUrl ? "Cambiar imagen" : "Subir imagen"}
              </Button>
              {values.imageFile && (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 rounded-full px-5"
                  disabled={isBusy}
                  onClick={() => setCropOpen(true)}
                >
                  Ajustar recorte
                </Button>
              )}
              {values.imageFile && (
                <span className="max-w-56 truncate text-xs text-muted-foreground">
                  {values.imageFile.name} · {formatFileSize(values.imageFile.size)}
                </span>
              )}
              {unreadable && (
                <span role="alert" className="text-xs text-destructive">
                  {errorMessages.INVALID_FILE_TYPE}
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  optimize.reset();
                  setUnreadable(false);
                  setSource(file);
                  setCropOpen(true);
                }
                e.target.value = ""; // permite volver a elegir el mismo archivo
              }}
            />
          </div>
        </FormSection>

        <FormSection id="service-visibility" title="Visibilidad">
          <RadioListField
            name="visibility"
            labelledBy="service-visibility"
            value={values.isActive ? "visible" : "hidden"}
            onChange={(v) => set("isActive", v === "visible")}
            options={VISIBILITY_OPTIONS}
            disabled={save.isPending}
          />
        </FormSection>

        <FormCardActions
          isSubmitting={isBusy}
          label={service ? "Guardar cambios" : "Crear servicio"}
          pendingLabel={optimize.isPending ? "Optimizando foto…" : service ? "Guardando…" : "Creando…"}
          onCancel={() => router.push("/dashboard/services")}
          error={save.error?.message}
        />
      </FormCard>
      {/* Fuera del formulario: su «submit» burbujearía por el portal y guardaría el servicio. */}
      <Dialog
        open={cropOpen}
        onOpenChange={(open) => {
          if (!open && !optimize.isPending) setCropOpen(false);
        }}
      >
        {source && sourceUrl && (
          <CropDialog
            key={sourceUrl}
            src={sourceUrl}
            isPending={optimize.isPending}
            error={optimize.error?.message}
            onCancel={() => setCropOpen(false)}
            onCrop={(area) => optimize.mutate({ file: source, area })}
            onUnreadable={() => {
              setCropOpen(false);
              setSource(null);
              setUnreadable(true);
            }}
          />
        )}
      </Dialog>
    </>
  );
}
