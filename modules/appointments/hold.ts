/** Tiempo que tiene una clienta para confirmar el horario que eligió. */
export const SLOT_HOLD_MS = 3 * 60 * 1000;

/** Canal y evento de tiempo real. El aviso no lleva datos: quien lo recibe vuelve a consultar la API. */
export const APPOINTMENTS_CHANNEL = "appointments";
export const APPOINTMENTS_EVENT = "changed";
