// Cómo se le cuenta al cliente si algo está disponible. Va aparte porque lo usan
// el catálogo, la ficha y (más adelante) el carrito y el asistente.

export const LOW_STOCK = 2;

export type Availability =
  | { kind: "in_stock"; units: number }
  | { kind: "low_stock"; units: number }
  | { kind: "reservable"; units: number; arrives: string | null }
  | { kind: "sold_out" };

export function availabilityOf(onHand: number, reservable: number, nextArrival: string | null): Availability {
  if (onHand > LOW_STOCK) return { kind: "in_stock", units: onHand };
  if (onHand > 0) return { kind: "low_stock", units: onHand };
  if (reservable > 0) return { kind: "reservable", units: reservable, arrives: nextArrival };
  return { kind: "sold_out" };
}
