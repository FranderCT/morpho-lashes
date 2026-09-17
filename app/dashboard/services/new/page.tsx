"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { DashboardBreadcrumb } from "@/components/dashboard-breadcrumb";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { saveService } from "../save-service";
import { initialFormValues, ServiceFormFields } from "../service-form-fields";

export default function NewServicePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [formValues, setFormValues] = useState(() => initialFormValues(null));

  const saveMutation = useMutation({
    mutationFn: saveService,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["services"] });
      router.push("/dashboard/services");
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <DashboardBreadcrumb page="Nuevo servicio" />

      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          render={<Link href="/dashboard/services" />}
        >
          <ArrowLeft data-icon="inline-start" />
          Volver a servicios
        </Button>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Nuevo servicio
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Define un tipo de servicio que las clientas podrán elegir al
          reservar.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <ServiceFormFields
          formId="new-service-form"
          editingService={null}
          values={formValues}
          onValuesChange={setFormValues}
          isPending={saveMutation.isPending}
          errorMessage={saveMutation.error?.message}
          onSubmit={(values) => saveMutation.mutate({ service: null, values })}
        />

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" render={<Link href="/dashboard/services" />}>
            Cancelar
          </Button>
          <Button type="submit" form="new-service-form" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? <Spinner data-icon="inline-start" /> : null}
            Crear servicio
          </Button>
        </div>
      </div>
    </div>
  );
}
