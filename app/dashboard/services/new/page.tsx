"use client";

import { PageHeader } from "@/components/page-header";
import { ServiceForm } from "../service-form";

export default function NewServicePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        crumb={[{ label: "Servicios", href: "/dashboard/services" }, { label: "Nuevo servicio" }]}
        title="Nuevo servicio"
        description="Un tipo de servicio que las clientas podrán elegir al reservar."
        size="lg"
      />
      <div className="mt-2">
        <ServiceForm service={null} />
      </div>
    </div>
  );
}
