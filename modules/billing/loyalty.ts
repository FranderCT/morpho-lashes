/** Regla de fidelidad, compartida por el servidor y el formulario de cobro. */
export type LoyaltySettings = {
  /** Servicios pagados necesarios para ganar el descuento. */
  loyaltyThreshold: number;
  /** Porcentaje de descuento; 0 lo desactiva. */
  loyaltyDiscountPercent: number;
};

/**
 * Descuento de la siguiente factura: es permanente desde que la clienta ya tiene
 * `loyaltyThreshold` servicios pagados (los de la factura actual no cuentan).
 */
export function discountPercentFor(paidServices: number, settings: LoyaltySettings): number {
  return paidServices >= settings.loyaltyThreshold ? settings.loyaltyDiscountPercent : 0;
}

/** Monto del descuento en céntimos, redondeado a colones enteros. */
export function discountCentsFor(subtotalCents: number, percent: number): number {
  return Math.round((subtotalCents * percent) / 100 / 100) * 100;
}
