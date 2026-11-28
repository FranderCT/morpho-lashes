"use client";

import { useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { useParams } from "next/navigation";
import { Notice } from "@/components/notice";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchServices } from "../../types";
import { ServiceForm } from "../../service-form";

export default function EditServicePage() {
  const { idService } = useParams<{ idService: string }>();
  const { data: services, isLoading } = useQuery({ queryKey: ["services"], queryFn: fetchServices });
  const service = services?.find((s) => s.idService === idService);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        crumb={[{ label: "Servicios", href: "/dashboard/services" }, { label: "Editar servicio" }]}
        title="Editar servicio"
        size="lg"
      />
      <div className="mt-2">
        {isLoading ? (
          <Skeleton className="h-[32rem] w-full rounded-xl" />
        ) : service ? (
          <ServiceForm key={service.idService} service={service} />
        ) : (
          <Notice icon={SearchX} title="Servicio no encontrado" text="Puede que haya sido eliminado." />
        )}
      </div>
    </div>
  );
}
