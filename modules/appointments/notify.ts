import { after } from "next/server";
import { supabase } from "@/lib/supabase";
import { APPOINTMENTS_CHANNEL, APPOINTMENTS_EVENT } from "./hold";

/**
 * Avisa a las pantallas abiertas que cambiaron los horarios (Supabase Realtime, por HTTP).
 * Sale después de responder y nunca hace fallar la operación: sin aviso, las pantallas
 * se ponen al día con su consulta periódica.
 */
export function notifyAppointmentsChanged() {
  after(async () => {
    const channel = supabase.channel(APPOINTMENTS_CHANNEL);
    try {
      const result = await channel.httpSend(APPOINTMENTS_EVENT, {}, { timeout: 3000 });
      if (!result.success) console.error("[realtime]", result.status, result.error);
    } catch (error) {
      console.error("[realtime]", error);
    } finally {
      await supabase.removeChannel(channel);
    }
  });
}
