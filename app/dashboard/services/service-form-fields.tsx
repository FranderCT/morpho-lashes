"use client";

import { useEffect, useMemo } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CurrencyInput } from "@/components/currency-input";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Service, ServiceFormValues } from "./types";

export function initialFormValues(editingService: Service | null): ServiceFormValues {
  if (!editingService) {
    return {
      name: "",
      description: "",
      priceColones: "",
      durationMinutes: "60",
      isActive: true,
      imageFile: null,
    };
  }
  return {
    name: editingService.name,
    description: editingService.description,
    priceColones: String(Math.round(editingService.priceCents / 100)),
    durationMinutes: String(editingService.durationMinutes),
    isActive: editingService.isActive,
    imageFile: null,
  };
}

type ServiceFormFieldsProps = {
  formId: string;
  editingService: Service | null;
  values: ServiceFormValues;
  onValuesChange: (updater: (current: ServiceFormValues) => ServiceFormValues) => void;
  isPending: boolean;
  errorMessage?: string;
  onSubmit: (values: ServiceFormValues) => void;
};

export function ServiceFormFields({
  formId,
  editingService,
  values,
  onValuesChange,
  isPending,
  errorMessage,
  onSubmit,
}: ServiceFormFieldsProps) {
  const objectUrl = useMemo(
    () => (values.imageFile ? URL.createObjectURL(values.imageFile) : null),
    [values.imageFile]
  );
  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);
  const previewUrl = objectUrl ?? editingService?.imageUrl ?? null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form id={formId} onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="serviceName">Nombre</FieldLabel>
          <Input
            id="serviceName"
            name="name"
            minLength={2}
            maxLength={80}
            required
            disabled={isPending}
            value={values.name}
            onChange={(event) =>
              onValuesChange((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="serviceDescription">Información</FieldLabel>
          <textarea
            id="serviceDescription"
            name="description"
            required
            minLength={2}
            maxLength={500}
            disabled={isPending}
            rows={3}
            value={values.description}
            onChange={(event) =>
              onValuesChange((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="servicePrice">Precio (colones)</FieldLabel>
          <CurrencyInput
            id="servicePrice"
            name="priceColones"
            required
            disabled={isPending}
            value={values.priceColones}
            onChange={(priceColones) =>
              onValuesChange((current) => ({ ...current, priceColones }))
            }
          />
          <FieldDescription>Ejemplo: ₡45 000</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="serviceDuration">
            Tiempo estimado (minutos)
          </FieldLabel>
          <Input
            id="serviceDuration"
            name="durationMinutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            required
            disabled={isPending}
            value={values.durationMinutes}
            onChange={(event) =>
              onValuesChange((current) => ({
                ...current,
                durationMinutes: event.target.value,
              }))
            }
          />
          <FieldDescription>
            Solo se muestra a la clienta; no cambia la duración del horario.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="serviceImage">Imagen</FieldLabel>
          <div className="flex items-center gap-3">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt=""
                className="size-14 shrink-0 rounded-lg border object-cover"
              />
            ) : null}
            <Input
              id="serviceImage"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isPending}
              onChange={(event) =>
                onValuesChange((current) => ({
                  ...current,
                  imageFile: event.target.files?.[0] ?? null,
                }))
              }
            />
          </div>
          <FieldDescription>JPG, PNG o WEBP, máximo 5MB.</FieldDescription>
        </Field>

        <Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={values.isActive}
              disabled={isPending}
              onChange={(event) =>
                onValuesChange((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
              className="size-4 rounded border border-input"
            />
            Visible para reservar
          </label>
        </Field>

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}
      </FieldGroup>
    </form>
  );
}
