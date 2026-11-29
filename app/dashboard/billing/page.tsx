"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Percent, Plus, ReceiptText } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { gtCell, gtHead, gtHeadRow, gtHeader, gtRow } from "@/components/google-table";
import { ListCard } from "@/components/list-card";
import { PageHeader } from "@/components/page-header";
import { RowActions } from "@/components/row-actions";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fullDateFormatter, timeFormatter } from "@/lib/format-date";
import { formatPriceCents } from "@/lib/format-service";
import { cn } from "@/lib/utils";
import { paymentMethodLabels } from "@/modules/billing/payment-methods";
import { LoyaltyDialog } from "./loyalty-dialog";
import { billingRequest, fetchInvoices, type Invoice } from "./types";

const dateTime = (iso: string) => `${fullDateFormatter.format(new Date(iso))}, ${timeFormatter.format(new Date(iso))}`;

export default function BillingPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [loyaltyOpen, setLoyaltyOpen] = useState(false);
  const [toVoid, setToVoid] = useState<Invoice | null>(null);

  const {
    data: invoices = [],
    isLoading,
    error,
  } = useQuery({ queryKey: ["invoices"], queryFn: fetchInvoices });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((invoice) =>
      [String(invoice.number), invoice.customerName ?? "", ...invoice.items.map((item) => item.serviceName)].some(
        (value) => value.toLowerCase().includes(q),
      ),
    );
  }, [invoices, search]);

  const voidMutation = useMutation({
    mutationFn: (invoice: Invoice) =>
      billingRequest(`/api/billing/invoices/${invoice.idInvoice}`, "No se pudo anular la factura.", {
        method: "PATCH",
      }),
    onSuccess: () => {
      setToVoid(null);
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["billing-customers"] });
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumb="Facturación"
        title="Facturación"
        size="md"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-full px-4 text-sm"
              onClick={() => setLoyaltyOpen(true)}
            >
              <Percent /> Descuento
            </Button>
            <Link href="/dashboard/billing/new" className={cn(buttonVariants(), "h-10 rounded-full px-5 text-sm")}>
              <Plus /> Nueva factura
            </Link>
          </>
        }
      />

      <div className="mt-2 flex items-center gap-3">
        <SearchInput
          variant="soft"
          className="min-w-0"
          placeholder="Buscar por número, clienta o servicio"
          value={search}
          onChange={setSearch}
        />
      </div>

      <ListCard
        outlined
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && filtered.length === 0}
        emptyIcon={ReceiptText}
        emptyTitle={search ? "No se encontraron facturas" : "Aún no hay facturas"}
      >
        <Table>
          <TableHeader className={gtHeader}>
            <TableRow className={gtHeadRow}>
              <TableHead className={gtHead}>Factura</TableHead>
              <TableHead className={cn(gtHead, "max-md:hidden")}>Servicios</TableHead>
              <TableHead className={cn(gtHead, "max-md:hidden")}>Pago</TableHead>
              <TableHead className={cn(gtHead, "text-right")}>Total</TableHead>
              <TableHead className={cn(gtHead, "w-12")}>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((invoice) => {
              const voided = invoice.status === "VOIDED";
              const services = invoice.items.map((item) => item.serviceName).join(", ");
              return (
                <TableRow key={invoice.idInvoice} className={gtRow}>
                  <TableCell className={cn(gtCell, "whitespace-normal")}>
                    <p className="text-sm font-medium">
                      #{invoice.number} · {invoice.customerName ?? "Sin clienta"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dateTime(invoice.createdAt)}
                      {voided && <span className="font-medium text-destructive"> · Anulada</span>}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground md:hidden">
                      {services} · {paymentMethodLabels[invoice.paymentMethod]}
                    </p>
                  </TableCell>
                  <TableCell className={cn(gtCell, "max-w-xs whitespace-normal max-md:hidden")}>{services}</TableCell>
                  <TableCell className={cn(gtCell, "max-md:hidden")}>
                    {paymentMethodLabels[invoice.paymentMethod]}
                  </TableCell>
                  <TableCell className={cn(gtCell, "text-right tabular-nums")}>
                    <span className={cn(voided && "text-muted-foreground line-through")}>
                      {formatPriceCents(invoice.totalCents)}
                    </span>
                    {invoice.discountPercent > 0 && (
                      <p className="text-xs text-muted-foreground">−{invoice.discountPercent}%</p>
                    )}
                  </TableCell>
                  <TableCell className={gtCell}>
                    {!voided && (
                      <RowActions
                        variant="kebab"
                        actions={[
                          {
                            label: "Anular",
                            icon: Ban,
                            destructive: true,
                            onClick: () => {
                              voidMutation.reset();
                              setToVoid(invoice);
                            },
                          },
                        ]}
                      />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ListCard>

      <LoyaltyDialog open={loyaltyOpen} onClose={() => setLoyaltyOpen(false)} />

      <ConfirmDialog
        open={!!toVoid}
        icon={Ban}
        title={`¿Anular la factura #${toVoid?.number}?`}
        description="Queda en el historial como anulada y sus servicios dejan de contar para el descuento. No se puede deshacer."
        confirmLabel="Anular"
        pendingLabel="Anulando…"
        pending={voidMutation.isPending}
        error={voidMutation.error?.message}
        onConfirm={() => toVoid && voidMutation.mutate(toVoid)}
        onClose={() => setToVoid(null)}
      />
    </div>
  );
}
