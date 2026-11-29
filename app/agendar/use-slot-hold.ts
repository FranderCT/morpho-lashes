"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

/** Liberaciones en espera: permiten cancelar la de un desmontaje que enseguida se vuelve a montar. */
const pendingReleases = new Map<string, number>();

class SlotTakenError extends Error {}

async function requestHold(idSlot: string) {
  const response = await fetch(`/api/public/appointments/${idSlot}/hold`, { method: "POST" });
  if (response.status === 409) throw new SlotTakenError();
  if (!response.ok) throw new Error("No se pudo apartar el horario.");
  const { expiresInMs } = (await response.json()) as { expiresInMs: number };
  // Se calcula con el reloj del navegador, aunque no coincida con el del servidor.
  return { deadline: Date.now() + expiresInMs, durationMs: expiresInMs };
}

/**
 * Aparta el horario mientras la clienta está en la pantalla de confirmación y lleva la cuenta regresiva.
 * Al salir de la pantalla lo suelta.
 */
export function useSlotHold(idSlot: string, idUser: string | undefined, active: boolean) {
  const queryClient = useQueryClient();
  const enabled = !!idUser && active;

  const hold = useQuery({
    queryKey: ["slot-hold", idSlot, idUser],
    queryFn: () => requestHold(idSlot),
    enabled,
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [enabled]);

  useEffect(() => {
    if (!idUser) return;
    window.clearTimeout(pendingReleases.get(idSlot));
    return () => {
      pendingReleases.set(
        idSlot,
        window.setTimeout(() => {
          void fetch(`/api/public/appointments/${idSlot}/hold`, { method: "DELETE", keepalive: true }).then(() =>
            queryClient.invalidateQueries({ queryKey: ["public-appointment-slots"] }),
          );
        }, 0),
      );
    };
  }, [idSlot, idUser, queryClient]);

  const remainingMs = hold.data
    ? Math.max(0, Math.min(hold.data.deadline - now, hold.data.durationMs))
    : null;

  return {
    remainingMs,
    isHolding: enabled && hold.isFetching,
    isTaken: hold.error instanceof SlotTakenError,
    error: hold.error && !(hold.error instanceof SlotTakenError) ? hold.error.message : null,
    isExpired: remainingMs === 0 && !hold.isFetching,
    retry: () => {
      setNow(Date.now());
      void hold.refetch();
    },
  };
}
