"use client";

import { useQuery } from "@tanstack/react-query";
import { useAppointmentsRealtime } from "@/modules/appointments/use-realtime";
import { fetchAvailableSlots } from "./shared";

const QUERY_KEY = "public-appointment-slots";

/**
 * Horarios libres al día: tiempo real, una consulta justo cuando vence un apartado ajeno
 * y, de respaldo, una periódica (más seguida si no hay conexión en tiempo real).
 */
export function useAvailableSlots() {
  const connected = useAppointmentsRealtime(QUERY_KEY);
  return useQuery({
    queryKey: [QUERY_KEY],
    queryFn: fetchAvailableSlots,
    refetchInterval: (query) => {
      const fallback = connected ? 60_000 : 5_000;
      const release = query.state.data?.nextReleaseInMs;
      return release ? Math.min(release + 500, fallback) : fallback;
    },
    select: (data) => data.slots,
  });
}
