"use client";

import { PageHeader } from "@/components/page-header";
import { InvoiceForm } from "../invoice-form";

export default function NewInvoicePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        crumb={[{ label: "Facturación", href: "/dashboard/billing" }, { label: "Nueva factura" }]}
        title="Nueva factura"
        size="lg"
      />
      <div className="mt-2">
        <InvoiceForm />
      </div>
    </div>
  );
}
