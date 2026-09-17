"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Plus } from "lucide-react";
import { DashboardBreadcrumb } from "@/components/dashboard-breadcrumb";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DeleteServiceDialog } from "./delete-service-dialog";
import { saveService } from "./save-service";
import { ServiceFormDialog } from "./service-form-dialog";
import { ServicesTable } from "./services-table";
import { readServiceResponse, type Service } from "./types";

async function fetchServices(): Promise<Service[]> {
  const response = await fetch("/api/services");
  const data = await readServiceResponse<{ services: Service[] }>(
    response,
    "No se pudieron cargar los servicios."
  );
  return data.services;
}

export default function ServicesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);

  const {
    data: services = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["services"],
    queryFn: fetchServices,
  });

  const saveMutation = useMutation({
    mutationFn: saveService,
    onSuccess: () => {
      handleFormOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: ["services"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (service: Service) => {
      const response = await fetch(`/api/services/${service.idService}`, {
        method: "DELETE",
      });
      return readServiceResponse<{ ok: true }>(
        response,
        "No se pudo eliminar el servicio."
      );
    },
    onSuccess: () => {
      setServiceToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["services"] });
    },
  });

  function openEditDialog(service: Service) {
    saveMutation.reset();
    setEditingService(service);
    setFormKey((current) => current + 1);
    setFormOpen(true);
  }

  function handleFormOpenChange(open: boolean) {
    setFormOpen(open);
    if (!open) {
      setEditingService(null);
      saveMutation.reset();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <DashboardBreadcrumb page="Servicios" />

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Servicios</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isLoading
              ? "Cargando servicios…"
              : `${services.length} servicio${services.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <Button type="button" render={<Link href="/dashboard/services/new" />}>
          <Plus data-icon="inline-start" />
          Nuevo servicio
        </Button>
      </div>

      {isError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>No se pudieron cargar los servicios</AlertTitle>
          <AlertDescription>
            <p>Comprueba tu conexión y vuelve a intentarlo.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <ServicesTable
            services={services}
            isLoading={isLoading}
            onEdit={openEditDialog}
            onDelete={(service) => {
              deleteMutation.reset();
              setServiceToDelete(service);
            }}
          />
        </div>
      )}

      <ServiceFormDialog
        key={formKey}
        open={formOpen}
        editingService={editingService}
        isPending={saveMutation.isPending}
        errorMessage={saveMutation.error?.message}
        onOpenChange={handleFormOpenChange}
        onSubmit={(values) =>
          saveMutation.mutate({ service: editingService, values })
        }
      />

      <DeleteServiceDialog
        service={serviceToDelete}
        isPending={deleteMutation.isPending}
        errorMessage={deleteMutation.error?.message}
        onClose={() => {
          setServiceToDelete(null);
          deleteMutation.reset();
        }}
        onConfirm={(service) => deleteMutation.mutate(service)}
      />
    </div>
  );
}
