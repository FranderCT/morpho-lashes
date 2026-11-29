"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import { FormAlert, OutlinedTextField } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { UserAvatar, getInitials } from "@/components/user-avatar";
import { searchable } from "@/lib/utils";
import { PickerDialog } from "./picker-dialog";
import type { BillingCustomer } from "./types";

const displayName = (customer: BillingCustomer) => customer.fullName ?? customer.username;
const paidLabel = (count: number) => `${count} ${count === 1 ? "servicio pagado" : "servicios pagados"}`;

const MODES = [
  { registered: true, label: "Registrada" },
  { registered: false, label: "No registrada" },
];

/**
 * Primero se indica si la clienta está registrada: si lo está se busca en un diálogo;
 * si no, se puede escribir su nombre o dejarlo vacío.
 */
export function CustomerPicker({
  registered,
  onRegisteredChange,
  error,
  customers,
  selected,
  onSelect,
  walkInName,
  onWalkInNameChange,
  disabled,
}: {
  registered: boolean;
  onRegisteredChange: (registered: boolean) => void;
  error?: string | null;
  customers: BillingCustomer[];
  selected: BillingCustomer | null;
  onSelect: (customer: BillingCustomer | null) => void;
  walkInName: string;
  onWalkInNameChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div role="group" aria-label="¿La clienta está registrada?" className="grid grid-cols-2 gap-2 sm:flex">
        {MODES.map((mode) => (
          <Button
            key={mode.label}
            type="button"
            variant={registered === mode.registered ? "default" : "outline"}
            aria-pressed={registered === mode.registered}
            className="h-10 rounded-full px-5 text-sm"
            disabled={disabled}
            onClick={() => onRegisteredChange(mode.registered)}
          >
            {mode.label}
          </Button>
        ))}
      </div>

      {!registered ? (
        <OutlinedTextField
          label="Nombre"
          maxLength={80}
          value={walkInName}
          onChange={onWalkInNameChange}
          description="Opcional. Sin registro no acumula para el descuento."
          disabled={disabled}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {selected && (
            <div className="flex items-center gap-3 rounded-xl border px-4 py-3">
              <UserAvatar initials={getInitials(displayName(selected), selected.email)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{displayName(selected)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {paidLabel(selected.paidServices)} · {selected.email}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label="Quitar clienta"
                disabled={disabled}
                onClick={() => onSelect(null)}
              >
                <X />
              </Button>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="h-10 self-start rounded-full px-5 text-sm"
            disabled={disabled}
            onClick={() => setOpen(true)}
          >
            <Search /> {selected ? "Cambiar clienta" : "Buscar clienta"}
          </Button>
          {error && <FormAlert message={error} />}
        </div>
      )}

      <PickerDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Buscar clienta"
        placeholder="Nombre, correo o teléfono"
      >
        {(search) => {
          const q = searchable(search);
          const results = customers.filter((c) =>
            [displayName(c), c.email, c.phone ?? ""].some((v) => searchable(v).includes(q)),
          );
          if (results.length === 0) {
            return (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                {customers.length === 0 ? "Aún no hay clientas registradas." : "No hay clientas con esa búsqueda."}
              </p>
            );
          }
          return (
            <ul>
              {results.map((customer) => (
                <li key={customer.idUser} className="border-b last:border-0">
                  <button
                    type="button"
                    aria-current={customer.idUser === selected?.idUser || undefined}
                    className="flex w-full items-center gap-3 px-6 py-3 text-left transition-colors hover:bg-muted aria-current:bg-muted"
                    onClick={() => {
                      onSelect(customer);
                      setOpen(false);
                    }}
                  >
                    <UserAvatar initials={getInitials(displayName(customer), customer.email)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{displayName(customer)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{customer.email}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground max-sm:hidden">
                      {paidLabel(customer.paidServices)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          );
        }}
      </PickerDialog>
    </>
  );
}
