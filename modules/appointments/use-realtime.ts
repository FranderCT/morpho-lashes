"use client";

import { createClient } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { APPOINTMENTS_CHANNEL, APPOINTMENTS_EVENT } from "./hold";

// Clave publicable: pensada para el navegador. Las tablas tienen RLS sin políticas, así que no da acceso a datos.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/*
 * Una sola suscripción para toda la app, que se reparte entre las pantallas. Se crea con la primera
 * y se conserva: soltarla y volver a pedir el mismo canal al navegar daría conflictos.
 */
let started = false;
let connected = false;
const changeListeners = new Set<() => void>();
const statusListeners = new Set<() => void>();

function start() {
  if (started || !url || !key) return;
  started = true;
  createClient(url, key, { auth: { persistSession: false } })
    .channel(APPOINTMENTS_CHANNEL)
    .on("broadcast", { event: APPOINTMENTS_EVENT }, () => changeListeners.forEach((listener) => listener()))
    .subscribe((status) => {
      connected = status === "SUBSCRIBED";
      statusListeners.forEach((listener) => listener());
      // Al (re)conectar se recupera lo que haya cambiado mientras tanto.
      if (connected) changeListeners.forEach((listener) => listener());
    });
}

function subscribeStatus(listener: () => void) {
  statusListeners.add(listener);
  return () => void statusListeners.delete(listener);
}

/**
 * Vuelve a pedir `queryKey` cuando alguien cambia los horarios.
 * Devuelve si hay conexión, para consultar más seguido cuando no la hay.
 */
export function useAppointmentsRealtime(queryKey: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: [queryKey] });
    changeListeners.add(refresh);
    start();
    return () => void changeListeners.delete(refresh);
  }, [queryClient, queryKey]);

  return useSyncExternalStore(
    subscribeStatus,
    () => connected,
    () => false,
  );
}
