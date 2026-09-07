"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  dayFormatter,
  formatWeekRange,
  shortDateFormatter,
  timeFormatter,
} from "@/lib/format-date";
import { getMondayOfWeek } from "@/lib/schedule-week";

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

type PublicSlot = {
  idSlot: string;
  startAt: string;
};

async function fetchAvailableSlots(): Promise<PublicSlot[]> {
  const response = await fetch("/api/public/appointments");
  if (!response.ok) throw new Error("No se pudieron cargar los horarios.");
  const data = await response.json();
  return data.slots;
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

export default function AgendarPage() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(new Date()));
  const [selectedSlot, setSelectedSlot] = useState<PublicSlot | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedSlot, setConfirmedSlot] = useState<PublicSlot | null>(null);

  const { data: slots, isLoading } = useQuery({
    queryKey: ["public-appointment-slots"],
    queryFn: fetchAvailableSlots,
  });

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSlot) return;
      const response = await fetch(
        `/api/public/appointments/${selectedSlot.idSlot}/book`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerName, customerPhone }),
        }
      );
      if (response.status === 409) {
        throw new Error("Ese horario ya fue reservado. Elige otro.");
      }
      if (!response.ok) {
        throw new Error("No se pudo reservar. Intenta de nuevo.");
      }
    },
    onSuccess: () => {
      setConfirmedSlot(selectedSlot);
      setSelectedSlot(null);
      setCustomerName("");
      setCustomerPhone("");
      void queryClient.invalidateQueries({
        queryKey: ["public-appointment-slots"],
      });
    },
    onError: (error: Error) => {
      setBookingError(error.message);
    },
  });

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);
  const weekSlots = useMemo(
    () =>
      (slots ?? []).filter((slot) => {
        const t = new Date(slot.startAt).getTime();
        return t >= weekStart.getTime() && t < weekEnd.getTime();
      }),
    [slots, weekStart, weekEnd]
  );
  const grouped = useMemo(() => groupByDay(weekSlots), [weekSlots]);

  function openBooking(slot: PublicSlot) {
    setBookingError(null);
    setSelectedSlot(slot);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBookingError(null);
    bookMutation.mutate();
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-xl flex-col items-center gap-10 px-6 py-16 font-sans">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="font-[family-name:var(--font-display)] text-sm italic tracking-wide text-[#a9835a]">
          Morpho
        </span>
        <h1 className="font-[family-name:var(--font-display)] text-4xl text-foreground">
          Citas disponibles
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Elige un horario y déjanos tus datos. Te confirmamos por WhatsApp.
        </p>
      </div>

      {confirmedSlot && (
        <div className="w-full rounded-xl border border-[#a9835a]/30 bg-[#a9835a]/5 p-4 text-center text-sm text-foreground">
          Listo, quedó reservado tu horario del{" "}
          <span className="font-medium">
            {dayFormatter.format(new Date(confirmedSlot.startAt))}{" "}
            {shortDateFormatter.format(new Date(confirmedSlot.startAt))}
          </span>{" "}
          a las{" "}
          <span className="font-medium">
            {timeFormatter.format(new Date(confirmedSlot.startAt))}
          </span>
          . Te contactaremos para confirmar.
        </div>
      )}

      <div className="flex w-full items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Semana anterior"
            onClick={() => setWeekStart((current) => addDays(current, -7))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
          >
            Hoy
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Semana siguiente"
            onClick={() => setWeekStart((current) => addDays(current, 7))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <span className="text-sm font-medium capitalize text-muted-foreground">
          {formatWeekRange(weekStart)}
        </span>
      </div>

      <div className="flex w-full flex-col gap-6">
        {isLoading ? (
          <p className="text-center text-sm text-muted-foreground">
            Cargando horarios…
          </p>
        ) : grouped.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            No hay citas disponibles esta semana. Prueba otra semana.
          </p>
        ) : (
          grouped.map(([dayKey, daySlots]) => {
            const sample = new Date(daySlots[0].startAt);
            return (
              <div key={dayKey} className="flex items-center gap-4">
                <div className="w-24 shrink-0">
                  <p className="text-sm font-medium capitalize text-foreground">
                    {dayFormatter.format(sample)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {shortDateFormatter.format(sample)}
                  </p>
                </div>
                <div className="flex flex-1 flex-wrap gap-2">
                  {daySlots.map((slot) => (
                    <button
                      key={slot.idSlot}
                      type="button"
                      onClick={() => openBooking(slot)}
                      className="rounded-full bg-muted px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-[#a9835a]/15"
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

      <Dialog
        open={!!selectedSlot}
        onOpenChange={(open) => !open && setSelectedSlot(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirma tu cita</DialogTitle>
            <DialogDescription>
              {selectedSlot && (
                <>
                  {dayFormatter.format(new Date(selectedSlot.startAt))}{" "}
                  {shortDateFormatter.format(new Date(selectedSlot.startAt))}, a
                  las {timeFormatter.format(new Date(selectedSlot.startAt))}.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field data-invalid={!!bookingError || undefined}>
              <FieldLabel htmlFor="customerName">Nombre</FieldLabel>
              <Input
                id="customerName"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                required
                minLength={2}
              />
            </Field>
            <Field data-invalid={!!bookingError || undefined}>
              <FieldLabel htmlFor="customerPhone">WhatsApp / Teléfono</FieldLabel>
              <Input
                id="customerPhone"
                type="tel"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                required
                minLength={6}
              />
              {bookingError && (
                <p className="text-sm text-destructive">{bookingError}</p>
              )}
            </Field>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedSlot(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={bookMutation.isPending}>
                {bookMutation.isPending ? (
                  <Spinner data-icon="inline-start" />
                ) : null}
                Reservar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
