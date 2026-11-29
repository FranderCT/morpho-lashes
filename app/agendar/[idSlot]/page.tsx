"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isValidPhoneNumber } from "react-phone-number-input";
import { CalendarClock, CalendarX, Check, Timer, TimerOff } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { FormAlert, OutlinedPhoneField, OutlinedTextareaField, OutlinedTextField } from "@/components/outlined-fields";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/hooks/useSession";
import { dayFormatter, shortDateFormatter, timeFormatter } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { AccountMenu } from "../account-menu";
import { SelectedService, useSelectedService } from "../selected-service";
import { formatSlot, type PublicSlot } from "../shared";
import { useAvailableSlots } from "../use-available-slots";
import { useSlotHold } from "../use-slot-hold";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-medium">{title}</h2>
      {children}
    </section>
  );
}

function Crumbs() {
  return (
    <div className="flex min-h-8 items-center justify-between gap-4">
      <PageBreadcrumb
        home={{ label: "Inicio", href: "/" }}
        items={[{ label: "Agendar cita", href: "/agendar" }, { label: "Confirmar cita" }]}
      />
      <AccountMenu />
    </div>
  );
}

/** 125000 → «2:05». */
function formatCountdown(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Página de reserva de un horario: la clienta confirma el día, sus datos de contacto y, si quiere, deja notas. */
export default function ReservarPage() {
  // useSearchParams (servicio elegido) necesita un límite de Suspense.
  return (
    <Suspense>
      <Reservar />
    </Suspense>
  );
}

function Reservar() {
  const { idSlot } = useParams<{ idSlot: string }>();
  const queryClient = useQueryClient();
  const { data: sessionUser, isLoading: sessionLoading } = useSession();
  // null = la clienta aún no lo editó: se usa lo de su cuenta.
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { service, query, isLoading: serviceLoading } = useSelectedService();
  const [booked, setBooked] = useState<PublicSlot | null>(null);

  const { data: slots, isLoading: slotsLoading } = useAvailableSlots();

  const listed = slots?.find((item) => item.idSlot === idSlot) ?? null;
  // Con sesión, el horario queda apartado 3 minutos para confirmarlo.
  const hold = useSlotHold(idSlot, sessionUser?.idUser, !!listed && !booked);
  const name = customerName ?? sessionUser?.fullName ?? "";
  const phone = customerPhone ?? sessionUser?.phone ?? "";

  const book = useMutation({
    mutationFn: async (target: PublicSlot) => {
      if (name.trim().length < 2) throw new Error("Escribe tu nombre.");
      if (!isValidPhoneNumber(phone)) throw new Error("Ingresa un número de teléfono válido.");

      const response = await fetch(`/api/public/appointments/${target.idSlot}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          idService: service?.idService,
          notes,
        }),
      });
      if (response.status === 401) {
        void queryClient.invalidateQueries({ queryKey: ["session"] });
        throw new Error("Tu sesión expiró. Vuelve a iniciar sesión con Google.");
      }
      if (response.status === 409) {
        const data = await response.json().catch(() => null);
        if (data?.error === "HOLD_EXPIRED") {
          hold.retry();
          throw new Error("Se venció el tiempo. Apartamos el horario de nuevo: confirma otra vez.");
        }
        void queryClient.invalidateQueries({ queryKey: ["public-appointment-slots"] });
        throw new Error("Ese horario ya fue reservado. Elige otro.");
      }
      if (response.status === 400) {
        const data = await response.json().catch(() => null);
        if (data?.error === "SERVICE_UNAVAILABLE") {
          void queryClient.invalidateQueries({ queryKey: ["public-services"] });
          throw new Error("Ese servicio ya no está disponible. Revisa tu cita y confirma de nuevo.");
        }
        throw new Error("Revisa tus datos e inténtalo de nuevo.");
      }
      if (!response.ok) throw new Error("No se pudo reservar. Intenta de nuevo.");
    },
    onSuccess: (_data, target) => {
      setBooked(target);
      window.scrollTo({ top: 0 });
      void queryClient.invalidateQueries({ queryKey: ["session"] });
      void queryClient.invalidateQueries({ queryKey: ["public-appointment-slots"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  // Mientras se confirma, el aviso en tiempo real puede sacarlo de la lista antes de que llegue la respuesta.
  const slot = listed ?? (book.isPending ? book.variables : null);

  if (booked) {
    return (
      <main className="flex flex-1 flex-col items-center px-4 pt-4 pb-12 text-center md:px-6">
        <div className="mb-12 w-full max-w-2xl text-left">
          <Crumbs />
        </div>
        <div className="flex size-16 items-center justify-center rounded-full border-2 border-emerald-600 text-emerald-600">
          <Check className="size-8" />
        </div>
        <h1 className="mt-5 text-2xl font-normal tracking-tight">¡Listo, ya tienes tu cita!</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Reservaste tu cita para el{" "}
          <span className="font-medium text-foreground">{formatSlot(booked.startAt)}</span>.
        </p>
        <Link href="/agendar" className={cn(buttonVariants(), "mt-8 h-10 rounded-full px-6")}>
          Ver más horarios
        </Link>
      </main>
    );
  }

  if (slotsLoading) {
    return (
      <main className="flex-1 px-4 pt-4 pb-12 md:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <Crumbs />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </main>
    );
  }

  if (!slot || (hold.isTaken && !book.isPending)) {
    return (
      <main className="flex flex-1 flex-col items-center px-4 pt-4 pb-12 text-center md:px-6">
        <div className="mb-12 w-full max-w-2xl text-left">
          <Crumbs />
        </div>
        <div className="flex size-14 items-center justify-center rounded-full border">
          <CalendarX className="size-7 text-muted-foreground/50" />
        </div>
        <h1 className="mt-4 text-xl font-normal">Este horario ya no está disponible</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Alguien más lo reservó, lo está reservando o ya pasó. Elige otro.
        </p>
        <Link href={`/agendar${query}`} className={cn(buttonVariants({ variant: "outline" }), "mt-6 h-10 rounded-full px-5")}>
          Ver horarios
        </Link>
      </main>
    );
  }

  if (hold.isExpired && !book.isPending) {
    return (
      <main className="flex flex-1 flex-col items-center px-4 pt-4 pb-12 text-center md:px-6">
        <div className="mb-12 w-full max-w-2xl text-left">
          <Crumbs />
        </div>
        <div className="flex size-14 items-center justify-center rounded-full border">
          <TimerOff className="size-7 text-muted-foreground/50" />
        </div>
        <h1 className="mt-4 text-xl font-normal">Se acabó el tiempo</h1>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Pasaron los 3 minutos para confirmar y el horario volvió a quedar libre.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href={`/agendar${query}`} className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-full px-5")}>
            Ver horarios
          </Link>
          <Button
            type="button"
            className="h-10 rounded-full px-6"
            onClick={() => {
              setError(null);
              hold.retry();
            }}
          >
            Intentar de nuevo
          </Button>
        </div>
      </main>
    );
  }

  const start = new Date(slot.startAt);

  return (
    <main className="flex flex-1 flex-col px-4 pt-4 md:px-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          book.mutate(slot);
        }}
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8"
      >
        <div className="flex flex-col gap-3">
          <Crumbs />
          <h1 className="text-2xl font-normal tracking-tight">Confirma tu cita</h1>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border px-5 py-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <CalendarClock className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium first-letter:uppercase">
              {dayFormatter.format(start)} {shortDateFormatter.format(start)}
            </p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {timeFormatter.format(start)}
            </p>
          </div>
          <Link href={`/agendar${query}`} className="shrink-0 text-sm font-medium text-foreground hover:underline">
            Cambiar
          </Link>
        </div>

        {sessionUser && hold.remainingMs !== null && (
          <p
            role="timer"
            className="-mt-4 flex items-center gap-2 rounded-2xl bg-muted px-5 py-3 text-sm font-medium"
          >
            <Timer className="size-4 shrink-0" aria-hidden />
            <span>
              Apartado para ti. Confirma en{" "}
              <span className="tabular-nums">{formatCountdown(hold.remainingMs)}</span>
            </span>
          </p>
        )}
        {hold.error && (
          <div className="-mt-4 flex flex-col items-start gap-2">
            <FormAlert message={hold.error} />
            <Button type="button" variant="outline" className="h-10 rounded-full px-5" onClick={hold.retry}>
              Reintentar
            </Button>
          </div>
        )}

        {service && (
          <Section title="Servicio">
            <SelectedService service={service} removeHref={`/agendar/${idSlot}`} />
          </Section>
        )}

        <Section title="Tus datos">
          {sessionLoading ? (
            <Skeleton className="h-40 w-full rounded-xl" />
          ) : !sessionUser ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border px-6 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                Inicia sesión con Google para reservar. Volverás aquí y te apartamos el horario 3 minutos.
              </p>
              <GoogleSignInButton returnTo={`/agendar/${idSlot}${query}`} className="max-w-xs" />
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <OutlinedTextField label="Nombre" required value={name} onChange={setCustomerName} />
              <OutlinedTextField
                label="Correo electrónico"
                value={sessionUser.email}
                onChange={() => {}}
                disabled
                description="Es el de tu cuenta de Google."
              />
              <OutlinedPhoneField label="WhatsApp / Teléfono" required value={phone} onChange={setCustomerPhone} />
              <OutlinedTextareaField
                label="Notas"
                value={notes}
                onChange={setNotes}
                maxLength={500}
                description="Opcional: el estilo que buscas, alergias u otro detalle."
              />
            </div>
          )}
        </Section>

        {error && <FormAlert message={error} />}

        {/* Barra fija con el botón, siempre a mano. */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-auto flex items-center justify-end gap-4 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
          <Button
            type="submit"
            className="h-10 shrink-0 rounded-full px-6"
            disabled={book.isPending || !sessionUser || serviceLoading || !hold.remainingMs}
          >
            {book.isPending && <Spinner data-icon="inline-start" />}
            Confirmar cita
          </Button>
        </div>
      </form>
    </main>
  );
}
