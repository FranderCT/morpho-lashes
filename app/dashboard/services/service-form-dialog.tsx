"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { initialFormValues, ServiceFormFields } from "./service-form-fields";
import type { Service, ServiceFormValues } from "./types";

type ServiceFormDialogProps = {
  open: boolean;
  editingService: Service | null;
  isPending: boolean;
  errorMessage?: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ServiceFormValues) => void;
};

export function ServiceFormDialog({
  open,
  editingService,
  isPending,
  errorMessage,
  onOpenChange,
  onSubmit,
}: ServiceFormDialogProps) {
  const [formValues, setFormValues] = useState(() =>
    initialFormValues(editingService)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar servicio</DialogTitle>
          <DialogDescription>
            Actualiza el nombre, la información, el precio o el tiempo
            estimado.
          </DialogDescription>
        </DialogHeader>

        <ServiceFormFields
          formId="service-form"
          editingService={editingService}
          values={formValues}
          onValuesChange={setFormValues}
          isPending={isPending}
          errorMessage={errorMessage}
          onSubmit={onSubmit}
        />

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button type="submit" form="service-form" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Guardar cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
