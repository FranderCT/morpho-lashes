"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { FormAlert } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { formatPriceCents, groupServicesByCategory } from "@/lib/format-service";
import { searchable } from "@/lib/utils";
import type { Service } from "../services/types";
import { PickerDialog } from "./picker-dialog";

/** Servicios adquiridos: la lista elegida en el formulario y un diálogo para buscarlos y marcarlos. */
export function ServicePicker({
  services,
  selectedIds,
  onChange,
  error,
  disabled,
}: {
  services: Service[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = services.filter((service) => selectedIds.includes(service.idService));

  const toggle = (idService: string, checked: boolean) =>
    onChange(checked ? [...selectedIds, idService] : selectedIds.filter((id) => id !== idService));

  if (services.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No hay servicios.{" "}
        <Link href="/dashboard/services/new" className="font-medium text-foreground underline">
          Crea uno
        </Link>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {selected.length > 0 && (
        <ul className="overflow-hidden rounded-xl border">
          {selected.map((service) => (
            <li key={service.idService} className="flex items-center gap-3 border-b py-2 pr-2 pl-4 last:border-0">
              <span className="min-w-0 flex-1 text-sm">{service.name}</span>
              <span className="text-sm font-medium tabular-nums">{formatPriceCents(service.priceCents)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={`Quitar ${service.name}`}
                disabled={disabled}
                onClick={() => toggle(service.idService, false)}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button
        type="button"
        variant="outline"
        className="h-10 self-start rounded-full px-5 text-sm"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Plus /> {selected.length > 0 ? "Agregar otro servicio" : "Agregar servicio"}
      </Button>
      {error && <FormAlert message={error} />}

      <PickerDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Buscar servicio"
        placeholder="Nombre o categoría"
        footer={
          <>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {selected.length} {selected.length === 1 ? "elegido" : "elegidos"}
            </p>
            <Button type="button" className="h-10 rounded-full px-6 text-sm" onClick={() => setOpen(false)}>
              Listo
            </Button>
          </>
        }
      >
        {(search) => {
          const q = searchable(search);
          const groups = groupServicesByCategory(
            services.filter((service) => searchable(`${service.name} ${service.category}`).includes(q)),
          );
          if (groups.length === 0) {
            return (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                No hay servicios con esa búsqueda.
              </p>
            );
          }
          return groups.map((group) => (
            <fieldset key={group.category}>
              <legend className="px-6 pt-4 pb-1 text-[13px] font-medium">{group.category}</legend>
              {group.services.map((service) => (
                <label
                  key={service.idService}
                  className="flex cursor-pointer items-center gap-3 px-6 py-3 transition-colors hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={selectedIds.includes(service.idService)}
                    onChange={(event) => toggle(service.idService, event.target.checked)}
                  />
                  <span className="min-w-0 flex-1 text-sm">{service.name}</span>
                  <span className="text-sm font-medium tabular-nums">{formatPriceCents(service.priceCents)}</span>
                </label>
              ))}
            </fieldset>
          ));
        }}
      </PickerDialog>
    </div>
  );
}
