"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isValidPhoneNumber } from "react-phone-number-input";
import { CalendarX, Check, ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { Brand } from "@/components/brand-mark";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { FormAlert, OutlinedPhoneField, OutlinedTextField } from "@/components/outlined-fields";
import { UserAvatar, getInitials } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/hooks/useSession";
import {
  dayFormatter,
  formatWeekRange,
  shortDateFormatter,
  timeFormatter,
} from "@/lib/format-date";
import { formatDuration, formatPriceCents } from "@/lib/format-service";
import { getMondayOfWeek } from "@/lib/schedule-week";
import { cn } from "@/lib/utils";
import { signOutService } from "@/modules/auth/services/auth-service";

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

type PublicSlot = { idSlot: string; startAt: string };

type PublicService = {
  idService: string;
  name: string;
  description: string;
  priceCents: number;
  durationMinutes: number;
};

async function fetchAvailableSlots(): Promise<PublicSlot[]> {
  const response = await fetch("/api/public/appointments");
  if (!response.ok) throw new Error("No se pudieron cargar los horarios.");
  const data = await response.json();
  return data.slots;
}

async function fetchPublicServices(): Promise<PublicService[]> {
  const response = await fetch("/api/public/services");
  if (!response.ok) throw new Error("No se pudieron cargar los servicios.");
  const data = await response.json();
  return data.services;
}

function groupByDay(slots: PublicSlot[]) {
  const groups = new Map<string, PublicSlot[]>();
  for (const slot of slots) {
    const key = new Date(slot.startAt).toDateString();
    const list = groups.get(key) ?? [];
    list.push(slot);
    groups.set(key, list);
  }
  return Array.from(groups.entries());
}

function formatSlot(slot: PublicSlot) {
  const date = new Date(slot.startAt);
  return `${dayFormatter.format(date)} ${shortDateFormatter.format(date)}, ${timeFormatter.format(date)}`;
}

/** Reservas para clientas: mismo lenguaje visual que el dashboard (planillas-cr). */
export default function AgendarPage() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));
  const [selectedSlot, setSelectedSlot] = useState<PublicSlot | null>(null);
  const [idService, setIdService] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedSlot, setConfirmedSlot] = useState<PublicSlot | null>(null);
  const { data: sessionUser, isLoading: sessionLoading } = useSession();

  const { data: slots, isLoading } = useQuery({
    queryKey: ["public-appointment-slots"],
    queryFn: fetchAvailableSlots,
  });

  const { data: services = [], isLoading: servicesLoading } = useQuery({
    queryKey: ["public-services"],
    queryFn: fetchPublicServices,
  });

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSlot) return;
      if (!idService) throw new Error("Elige el tipo de servicio.");
      if (customerName.trim().length < 2) throw new Error("Escribe tu nombre.");
      if (!isValidPhoneNumber(customerPhone)) throw new Error("Ingresa un número de teléfono válido.");

      const response = await fetch(`/api/public/appointments/${selectedSlot.idSlot}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName, customerPhone, idService }),
      });
      if (response.status === 401) {
        void queryClient.invalidateQueries({ queryKey: ["session"] });
        throw new Error("Tu sesión expiró. Vuelve a iniciar sesión con Google.");
      }
      if (response.status === 409) throw new Error("Ese horario ya fue reservado. Elige otro.");
      if (response.status === 400) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        if (body?.error === "SERVICE_UNAVAILABLE") throw new Error("Ese servicio ya no está disponible.");
        throw new Error("Revisa tus datos e inténtalo de nuevo.");
      }
      if (!response.ok) throw new Error("No se pudo reservar. Intenta de nuevo.");
    },
    onSuccess: () => {
      setConfirmedSlot(selectedSlot);
      setSelectedSlot(null);
      setIdService("");
      void queryClient.invalidateQueries({ queryKey: ["session"] });
      void queryClient.invalidateQueries({ queryKey: ["public-appointment-slots"] });
    },
    onError: (error: Error) => setBookingError(error.message),
  });

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);
  const weekSlots = useMemo(
    () =>
      (slots ?? []).filter((slot) => {
        const t = new Date(slot.startAt).getTime();
        return t >= weekStart.getTime() && t < weekEnd.getTime();
      }),
    [slots, weekStart, weekEnd],
  );
  const grouped = useMemo(() => groupByDay(weekSlots), [weekSlots]);

  function openBooking(slot: PublicSlot) {
    setBookingError(null);
    if (sessionUser) {
      setCustomerName((current) => current || sessionUser.fullName || "");
      setCustomerPhone((current) => current || sessionUser.phone || "");
    }
    setSelectedSlot(slot);
  }

  async function handleSignOut() {
    await signOutService();
    queryClient.removeQueries({ queryKey: ["session"] });
    void queryClient.invalidateQueries({ queryKey: ["session"] });
  }

  const displayName = sessionUser ? (sessionUser.fullName ?? sessionUser.username) : "";

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b bg-background px-4 md:px-6">
        <Brand />
        {sessionLoading ? (
          <Skeleton className="size-8 rounded-full" />
        ) : sessionUser ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Cuenta"
              className="rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <UserAvatar initials={getInitials(displayName, sessionUser.email)} src={sessionUser.avatarUrl} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="mt-1 w-56 rounded-lg">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Mi cuenta</DropdownMenuLabel>
                <div className="grid px-1.5 pb-1.5 text-sm leading-tight">
                  <span className="truncate font-medium">{displayName}</span>
                  <span className="truncate text-xs text-muted-foreground">{sessionUser.email}</span>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void handleSignOut()}>
                  <LogOut className="size-4" /> Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <a
            href="/api/auth/google?returnTo=%2Fagendar"
            className="rounded-full px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            Iniciar sesión
          </a>
        )}
      </header>

      <main className="flex-1 px-4 pt-6 pb-12 md:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <div>
            <h1 className="text-2xl font-normal tracking-tight">Agenda tu cita</h1>
            <p className="text-sm text-muted-foreground">
              Elige un horario disponible. Te confirmamos por WhatsApp.
            </p>
          </div>

          {confirmedSlot && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200"
            >
              <Check className="mt-0.5 size-4 shrink-0" />
              <p>
                Listo, reservaste el <span className="font-medium">{formatSlot(confirmedSlot)}</span>. Te
                contactaremos para confirmar.
              </p>
            </div>
          )}

          {!sessionLoading && !sessionUser && (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-muted/50 px-6 py-6 text-center">
              <p className="text-sm text-muted-foreground">Inicia sesión con tu cuenta de Google para reservar.</p>
              <GoogleSignInButton returnTo="/agendar" className="max-w-xs" />
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="rounded-full"
                aria-label="Semana anterior"
                onClick={() => setWeekStart((current) => addDays(current, -7))}
              >
                <ChevronLeft />
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full px-4"
                onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
              >
                Hoy
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="rounded-full"
                aria-label="Semana siguiente"
                onClick={() => setWeekStart((current) => addDays(current, 7))}
              >
                <ChevronRight />
              </Button>
            </div>
            <span className="text-sm font-medium capitalize text-muted-foreground">
              {formatWeekRange(weekStart)}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border bg-card">
            {isLoading ? (
              <div className="divide-y">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 px-6 py-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-9 w-20 rounded-full" />
                    <Skeleton className="h-9 w-20 rounded-full" />
                  </div>
                ))}
              </div>
            ) : grouped.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16">
                <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                  <CalendarX className="size-7 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium">No hay horarios esta semana</p>
                <p className="text-xs text-muted-foreground">Prueba con la semana siguiente</p>
              </div>
            ) : (
              grouped.map(([dayKey, daySlots]) => {
                const sample = new Date(daySlots[0].startAt);
                return (
                  <div
                    key={dayKey}
                    className="flex flex-col gap-3 border-b px-6 py-4 last:border-0 sm:flex-row sm:items-center"
                  >
                    <div className="w-28 shrink-0">
                      <p className="text-sm font-medium capitalize">{dayFormatter.format(sample)}</p>
                      <p className="text-xs text-muted-foreground">{shortDateFormatter.format(sample)}</p>
                    </div>
                    <div className="flex flex-1 flex-wrap gap-2">
                      {daySlots.map((slot) => (
                        <button
                          key={slot.idSlot}
                          type="button"
                          onClick={() => openBooking(slot)}
                          className="h-9 rounded-full border px-4 text-sm font-medium tabular-nums transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary"
                        >
                          {timeFormatter.format(new Date(slot.startAt))}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      <Dialog open={!!selectedSlot} onOpenChange={(open) => !open && setSelectedSlot(null)}>
        <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-normal">Confirma tu cita</DialogTitle>
            <DialogDescription>
              {selectedSlot && formatSlot(selectedSlot)}
            </DialogDescription>
          </DialogHeader>

          {!sessionUser ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Para reservar este horario inicia sesión con Google. Volverás aquí para terminar tu reserva.
              </p>
              <GoogleSignInButton returnTo="/agendar" />
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setBookingError(null);
                bookMutation.mutate();
              }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-3">
                <p id="service-label" className="text-sm font-medium">
                  Tipo de servicio
                </p>
                {servicesLoading ? (
                  <Skeleton className="h-20 w-full rounded-xl" />
                ) : services.length === 0 ? (
                  <p className="text-sm text-destructive">No hay servicios disponibles por ahora.</p>
                ) : (
                  <div role="radiogroup" aria-labelledby="service-label" className="flex flex-col gap-2">
                    {services.map((service) => {
                      const selected = idService === service.idService;
                      return (
                        <button
                          key={service.idService}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setIdService(service.idService)}
                          className={cn(
                            "flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                            selected ? "border-2 border-primary bg-primary/[0.04] px-[15px] py-[11px]" : "hover:bg-muted/50",
                          )}
                        >
                          <span
                            aria-hidden
                            className={cn(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                              selected ? "border-primary" : "border-muted-foreground",
                            )}
                          >
                            {selected && <span className="size-2.5 rounded-full bg-primary" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="text-[15px] leading-5">{service.name}</span>
                              <span className="shrink-0 text-sm font-medium tabular-nums">
                                {formatPriceCents(service.priceCents)}
                              </span>
                            </span>
                            <span className="mt-1 line-clamp-2 block text-[13px] text-muted-foreground">
                              {service.description}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {formatDuration(service.durationMinutes)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <OutlinedTextField label="Nombre" required value={customerName} onChange={setCustomerName} />
              <OutlinedTextField
                label="Correo electrónico"
                value={sessionUser.email}
                onChange={() => {}}
                disabled
                description="Es el de tu cuenta de Google."
              />
              <OutlinedPhoneField
                label="WhatsApp / Teléfono"
                required
                value={customerPhone}
                onChange={setCustomerPhone}
              />

              {bookingError && <FormAlert message={bookingError} />}

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 rounded-full px-4 text-primary hover:bg-primary/10 hover:text-primary"
                  onClick={() => setSelectedSlot(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="h-10 rounded-full px-6"
                  disabled={bookMutation.isPending || services.length === 0}
                >
                  {bookMutation.isPending && <Spinner data-icon="inline-start" />}
                  Reservar
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
