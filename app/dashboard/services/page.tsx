"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, SearchX } from "lucide-react";
import { ListCard } from "@/components/list-card";
import { PageHeader } from "@/components/page-header";
import { SearchInput } from "@/components/search-input";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { DeleteServiceDialog } from "./delete-service-dialog";
import { ServicesTable } from "./services-table";
import { fetchServices, readServiceResponse, type Service } from "./types";

export default function ServicesPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [search, setSearch] = useState("");

  const {
    data: services = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["services"],
    queryFn: fetchServices,
  });

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;
    return services.filter((service) =>
      [service.name, service.description, service.category].some((v) => v.toLowerCase().includes(q))
    );
  }, [services, search]);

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

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumb="Servicios"
        title="Servicios"
        size="md"
        actions={
          <Link
            href="/dashboard/services/new"
            className={cn(buttonVariants(), "h-10 rounded-full px-5 text-sm max-sm:col-span-2")}
          >
            <Plus /> Nuevo servicio
          </Link>
        }
      />

      <div className="mt-2 flex items-center gap-3">
        <SearchInput
          variant="soft"
          className="min-w-0"
          placeholder="Buscar servicios"
          value={search}
          onChange={setSearch}
        />
      </div>

      <ListCard
        outlined
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && filteredServices.length === 0}
        emptyIcon={SearchX}
        emptyTitle="No se encontraron servicios"
      >
        <ServicesTable
          services={filteredServices}
          onEdit={(service) => router.push(`/dashboard/services/${service.idService}/edit`)}
          onDelete={(service) => {
            deleteMutation.reset();
            setServiceToDelete(service);
          }}
        />
      </ListCard>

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
