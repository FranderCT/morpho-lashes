"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarX, ChevronLeft, ChevronRight } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/useSession";
import { dayFormatter, formatWeekRange, shortDateFormatter, timeFormatter } from "@/lib/format-date";
import { getMondayOfWeek } from "@/lib/schedule-week";
import { AccountMenu } from "./account-menu";
import { SelectedService, useSelectedService } from "./selected-service";
import { fetchAvailableSlots, type PublicSlot } from "./shared";

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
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

/** Reservas para clientas: mismo lenguaje visual que el dashboard (planillas-cr). */
export default function AgendarPage() {
  // useSearchParams (servicio elegido) necesita un límite de Suspense.
  return (
    <Suspense>
      <Horarios />
    </Suspense>
  );
}

function Horarios() {
  // null = la clienta no ha cambiado de semana: se muestra la primera que tenga horarios.
  const [chosenWeek, setChosenWeek] = useState<Date | null>(null);
  const { data: sessionUser, isLoading: sessionLoading } = useSession();
  const { service, query } = useSelectedService();

  const { data: slots, isLoading } = useQuery({
    queryKey: ["public-appointment-slots"],
    queryFn: fetchAvailableSlots,
  });

  // Los horarios llegan ordenados y solo futuros: si esta semana tiene, el primero cae en ella.
  const firstStart = slots?.[0]?.startAt;
  const weekStart = useMemo(
    () => chosenWeek ?? getMondayOfWeek(firstStart ? new Date(firstStart) : new Date()),
    [chosenWeek, firstStart],
  );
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

  return (
    <>
      <main className="flex-1 px-4 pt-4 pb-12 md:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <div className="flex min-h-8 items-center justify-between gap-4">
            <PageBreadcrumb home={{ label: "Inicio", href: "/" }} items={[{ label: "Agendar cita" }]} />
            <AccountMenu />
          </div>
          <div>
            <h1 className="text-2xl font-normal tracking-tight">Agenda tu cita</h1>
            <p className="text-sm text-muted-foreground">
              Elige un horario disponible.
            </p>
          </div>

          {service && <SelectedService service={service} removeHref="/agendar" />}

          {!sessionLoading && !sessionUser && (
            <div className="flex flex-col items-center gap-3 rounded-xl border px-6 py-6 text-center">
              <p className="text-sm text-muted-foreground">Inicia sesión con tu cuenta de Google para reservar.</p>
              <GoogleSignInButton returnTo={`/agendar${query}`} className="max-w-xs" />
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
                onClick={() => setChosenWeek(addDays(weekStart, -7))}
              >
                <ChevronLeft />
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full px-4"
                onClick={() => setChosenWeek(null)}
              >
                Hoy
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="rounded-full"
                aria-label="Semana siguiente"
                onClick={() => setChosenWeek(addDays(weekStart, 7))}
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
                <div className="flex size-14 items-center justify-center rounded-full border">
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
                        <Link
                          key={slot.idSlot}
                          href={`/agendar/${slot.idSlot}${query}`}
                          className="flex h-9 items-center rounded-full border px-4 text-sm font-medium tabular-nums transition-colors hover:border-primary hover:bg-muted hover:text-foreground"
                        >
                          {timeFormatter.format(new Date(slot.startAt))}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </>
  );
}
