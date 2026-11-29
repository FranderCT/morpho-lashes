"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FormAlert, OutlinedTextField } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { LoyaltySettings } from "@/modules/billing/loyalty";
import { billingRequest, fetchLoyaltySettings } from "./types";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 3);

export function LoyaltyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: settings, error } = useQuery({
    queryKey: ["billing-settings"],
    queryFn: fetchLoyaltySettings,
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-5 rounded-2xl p-7 sm:max-w-md">
        <div>
          <DialogTitle className="text-xl font-semibold">Descuento por fidelidad</DialogTitle>
          <DialogDescription className="mt-2">
            Cuando una clienta junta esa cantidad de servicios pagados, recibe un correo y desde su siguiente factura
            tiene el descuento de forma permanente.
          </DialogDescription>
        </div>
        {error ? (
          <FormAlert message={error.message} />
        ) : !settings ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : (
          <LoyaltyForm settings={settings} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function LoyaltyForm({ settings, onClose }: { settings: LoyaltySettings; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [threshold, setThreshold] = useState(String(settings.loyaltyThreshold));
  const [percent, setPercent] = useState(String(settings.loyaltyDiscountPercent));

  const thresholdValid = Number(threshold) >= 1 && Number(threshold) <= 100;
  const percentValid = percent !== "" && Number(percent) <= 100;

  const save = useMutation({
    mutationFn: () =>
      billingRequest("/api/billing/settings", "No se pudo guardar.", {
        method: "PUT",
        body: { loyaltyThreshold: Number(threshold), loyaltyDiscountPercent: Number(percent) },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["billing-settings"] });
      onClose();
    },
  });

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (thresholdValid && percentValid) save.mutate();
      }}
    >
      <OutlinedTextField
        label="Servicios para ganarlo"
        required
        inputMode="numeric"
        value={threshold}
        onChange={setThreshold}
        parse={digits}
        error={thresholdValid ? null : "Entre 1 y 100"}
        disabled={save.isPending}
      />
      <OutlinedTextField
        label="Descuento (%)"
        required
        inputMode="numeric"
        value={percent}
        onChange={setPercent}
        parse={digits}
        error={percentValid ? null : "Entre 0 y 100"}
        description="Con 0 se desactiva. Las facturas ya registradas no cambian."
        disabled={save.isPending}
      />
      {save.error && <FormAlert message={save.error.message} />}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="h-10 rounded-full px-4" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          type="submit"
          className="h-10 rounded-full px-6"
          disabled={save.isPending || !thresholdValid || !percentValid}
        >
          {save.isPending && <Spinner data-icon="inline-start" />}
          Guardar
        </Button>
      </div>
    </form>
  );
}
