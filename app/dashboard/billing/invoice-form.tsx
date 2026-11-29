"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import {
  FormAlert,
  FormCard,
  FormCardActions,
  FormSection,
  OutlinedTextareaField,
  OutlinedTextField,
  RadioListField,
} from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPriceCents } from "@/lib/format-service";
import { cn } from "@/lib/utils";
import { discountCentsFor, discountPercentFor } from "@/modules/billing/loyalty";
import { PAYMENT_METHODS, paymentMethodLabels, type PaymentMethod } from "@/modules/billing/payment-methods";
import { fetchServices } from "../services/types";
import { CustomerPicker } from "./customer-picker";
import { ServicePicker } from "./service-picker";
import {
  billingRequest,
  fetchBillingCustomers,
  fetchLoyaltySettings,
  type BillingCustomer,
  type Invoice,
} from "./types";

type Result = { invoice: Invoice; loyalty: { discountPercent: number } | null };

const PAYMENT_OPTIONS = PAYMENT_METHODS.map((value) => ({ value, label: paymentMethodLabels[value] }));

/** Cobro en tres pasos: clienta (opcional), servicios adquiridos y pago. */
export function InvoiceForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const customers = useQuery({ queryKey: ["billing-customers"], queryFn: fetchBillingCustomers });
  const services = useQuery({ queryKey: ["services"], queryFn: fetchServices });
  const settings = useQuery({ queryKey: ["billing-settings"], queryFn: fetchLoyaltySettings });

  const [registered, setRegistered] = useState(true);
  const [customer, setCustomer] = useState<BillingCustomer | null>(null);
  const [customerError, setCustomerError] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("SINPE");
  const [received, setReceived] = useState("");
  const [notes, setNotes] = useState("");
  const [serviceError, setServiceError] = useState(false);

  const chosen = (services.data ?? []).filter((service) => serviceIds.includes(service.idService));
  const subtotalCents = chosen.reduce((total, service) => total + service.priceCents, 0);
  const discountPercent =
    customer && settings.data ? discountPercentFor(customer.paidServices, settings.data) : 0;
  const discountCents = discountCentsFor(subtotalCents, discountPercent);
  const totalCents = subtotalCents - discountCents;
  const changeCents = Number(received) * 100 - totalCents;
  const cash = paymentMethod === "CASH";

  const save = useMutation({
    mutationFn: () =>
      billingRequest<Result>("/api/billing/invoices", "No se pudo registrar la factura.", {
        method: "POST",
        body: {
          idCustomer: customer?.idUser ?? null,
          customerName: customer ? undefined : walkInName,
          serviceIds: chosen.map((service) => service.idService),
          paymentMethod,
          notes,
          expectedTotalCents: totalCents,
        },
      }),
    onSuccess: () => {
      window.scrollTo({ top: 0 });
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["billing-customers"] });
    },
    onError: () => {
      // Si cambió un precio o el descuento, se vuelve a calcular con datos frescos.
      void queryClient.invalidateQueries({ queryKey: ["services"] });
      void queryClient.invalidateQueries({ queryKey: ["billing-settings"] });
      void queryClient.invalidateQueries({ queryKey: ["billing-customers"] }).then(() => {
        const fresh = queryClient.getQueryData<BillingCustomer[]>(["billing-customers"]);
        setCustomer((current) => fresh?.find((c) => c.idUser === current?.idUser) ?? null);
      });
    },
  });

  function reset() {
    setRegistered(true);
    setCustomer(null);
    setWalkInName("");
    setServiceIds([]);
    setReceived("");
    setNotes("");
    save.reset();
  }

  if (save.data) {
    const { invoice, loyalty } = save.data;
    return (
      <div className="flex flex-col items-center rounded-xl border bg-card px-6 py-10 text-center">
        <div className="flex size-16 items-center justify-center rounded-full border-2 border-emerald-600 text-emerald-600">
          <Check className="size-8" />
        </div>
        <h2 className="mt-5 text-2xl font-normal">Factura #{invoice.number} registrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {invoice.customerName ?? "Sin clienta"} · {paymentMethodLabels[invoice.paymentMethod]} ·{" "}
          <span className="font-medium text-foreground">{formatPriceCents(invoice.totalCents)}</span>
        </p>
        {loyalty && (
          <p role="status" className="mt-5 max-w-md rounded-xl border border-primary px-4 py-3 text-sm">
            ¡Ganó su descuento! Desde la próxima factura tiene {loyalty.discountPercent}% y se le envió un correo para
            avisarle.
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" className="h-10 rounded-full px-5" onClick={reset}>
            Nueva factura
          </Button>
          <Link href="/dashboard/billing" className={cn(buttonVariants(), "h-10 rounded-full px-6")}>
            Ver facturas
          </Link>
        </div>
      </div>
    );
  }

  const loadError = customers.error ?? services.error ?? settings.error;
  if (loadError) return <FormAlert message={loadError.message} />;
  if (!customers.data || !services.data || !settings.data) return <Skeleton className="h-96 w-full rounded-xl" />;

  return (
    <FormCard
      onSubmit={() => {
        // «Registrada» sin elegir a nadie no se cobra como si no lo estuviera: perdería sus servicios.
        const missingCustomer = registered && !customer;
        setCustomerError(missingCustomer);
        setServiceError(chosen.length === 0);
        if (!missingCustomer && chosen.length > 0 && !save.isPending) save.mutate();
      }}
    >
      <FormSection id="invoice-customer" title="Clienta" note="¿Está registrada?">
        <CustomerPicker
          registered={registered}
          onRegisteredChange={(next) => {
            setRegistered(next);
            setCustomerError(false);
            if (!next) setCustomer(null);
          }}
          error={customerError ? "Elige la clienta o marca «No registrada»." : null}
          customers={customers.data}
          selected={customer}
          onSelect={(next) => {
            setCustomer(next);
            setCustomerError(false);
          }}
          walkInName={walkInName}
          onWalkInNameChange={setWalkInName}
          disabled={save.isPending}
        />
      </FormSection>

      <FormSection id="invoice-services" title="Servicios" note="Los que adquirió.">
        <ServicePicker
          services={services.data}
          selectedIds={serviceIds}
          onChange={(ids) => {
            setServiceIds(ids);
            setServiceError(false);
          }}
          error={serviceError ? "Elige al menos un servicio." : null}
          disabled={save.isPending}
        />
      </FormSection>

      <FormSection id="invoice-payment" title="Pago">
        <RadioListField
          name="paymentMethod"
          labelledBy="invoice-payment"
          value={paymentMethod}
          onChange={(value) => setPaymentMethod(value as PaymentMethod)}
          options={PAYMENT_OPTIONS}
          disabled={save.isPending}
          inline
        />
        {cash && (
          <OutlinedTextField
            label="Paga con"
            inputMode="numeric"
            start="₡"
            value={received}
            onChange={setReceived}
            parse={(text) => text.replace(/\D/g, "").slice(0, 8)}
            description={
              !received
                ? "Opcional: para calcular el vuelto."
                : changeCents >= 0
                  ? `Vuelto: ${formatPriceCents(changeCents)}`
                  : undefined
            }
            error={received && changeCents < 0 ? `Faltan ${formatPriceCents(-changeCents)}` : null}
            disabled={save.isPending}
          />
        )}
        <OutlinedTextareaField label="Notas" maxLength={500} value={notes} onChange={setNotes} />

        <dl className="flex flex-col gap-2 rounded-xl border px-5 py-4 text-sm tabular-nums" aria-live="polite">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatPriceCents(subtotalCents)}</dd>
          </div>
          {discountPercent > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Descuento por fidelidad ({discountPercent}%)</dt>
              <dd>−{formatPriceCents(discountCents)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t pt-2 text-lg font-medium">
            <dt>Total</dt>
            <dd>{formatPriceCents(totalCents)}</dd>
          </div>
        </dl>
      </FormSection>

      <FormCardActions
        isSubmitting={save.isPending}
        label="Registrar pago"
        pendingLabel="Registrando…"
        onCancel={() => router.push("/dashboard/billing")}
        error={save.error?.message}
      />
    </FormCard>
  );
}
