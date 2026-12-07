// Reglas de precio. Todo en céntimos.

export const SHIPPING_CENTS = 495;
export const FREE_SHIPPING_FROM_CENTS = 5000;
export const MAX_UNITS_PER_LINE = 20;

export type PricedLine = { unitPriceCents: number; quantity: number };

export type Totals = {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  // cuánto falta para el envío gratis (0 si ya lo tiene)
  missingForFreeShippingCents: number;
};

export function computeTotals(lines: PricedLine[]): Totals {
  const subtotalCents = lines.reduce((sum, l) => {
    if (!Number.isInteger(l.unitPriceCents) || l.unitPriceCents <= 0) {
      throw new Error(`Precio no válido: ${l.unitPriceCents}`);
    }
    if (!Number.isInteger(l.quantity) || l.quantity <= 0) {
      throw new Error(`Cantidad no válida: ${l.quantity}`);
    }
    return sum + l.unitPriceCents * l.quantity;
  }, 0);

  if (subtotalCents === 0) {
    return { subtotalCents: 0, shippingCents: 0, totalCents: 0, missingForFreeShippingCents: 0 };
  }

  const free = subtotalCents >= FREE_SHIPPING_FROM_CENTS;
  const shippingCents = free ? 0 : SHIPPING_CENTS;
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    missingForFreeShippingCents: free ? 0 : FREE_SHIPPING_FROM_CENTS - subtotalCents,
  };
}
