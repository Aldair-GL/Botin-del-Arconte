// Reglas de las reservas que no tocan la base de datos (así se prueban solas).

export type ReservationStatus = "active" | "ready" | "completed" | "cancelled" | "expired";

export const MAX_UNITS_PER_RESERVATION = 5;

const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  active: ["ready", "cancelled", "expired"],
  ready: ["completed", "cancelled", "expired"],
  completed: [],
  cancelled: [],
  expired: [],
};

export function canTransitionReservation(from: ReservationStatus, to: ReservationStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function customerCanCancelReservation(status: ReservationStatus): boolean {
  return canTransitionReservation(status, "cancelled");
}

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  active: "Apartada",
  ready: "Lista para recoger",
  completed: "Recogida",
  cancelled: "Cancelada",
  expired: "Caducada",
};

export type IncomingBatch = { fromLocationId: number; expectedOn: string; quantity: number };

// Las reservas no apuntan a un envío concreto: se van "comiendo" los envíos por orden
// de llegada. La fecha que se promete es la del envío donde cae la última unidad de esta reserva.
export function pickArrival(
  batches: IncomingBatch[],
  alreadyReserved: number,
  wanted: number,
): { fromLocationId: number; expectedOn: string } | null {
  if (!Number.isInteger(wanted) || wanted <= 0) throw new Error(`Cantidad no válida: ${wanted}`);

  const ordered = [...batches].sort((a, b) => a.expectedOn.localeCompare(b.expectedOn));
  const needed = Math.max(alreadyReserved, 0) + wanted;
  let accumulated = 0;
  for (const batch of ordered) {
    accumulated += batch.quantity;
    if (accumulated >= needed) return { fromLocationId: batch.fromLocationId, expectedOn: batch.expectedOn };
  }
  return null;
}

// Cuando llega un envío: qué reservas activas quedan cubiertas (por orden de llegada y enteras,
// sin saltarse a nadie) y cuántas unidades sobran para la venta normal.
export function splitArrival(
  active: { id: number; quantity: number }[],
  arrived: number,
): { readyIds: number[]; held: number; sellable: number } {
  const readyIds: number[] = [];
  let held = 0;
  for (const r of active) {
    if (held + r.quantity > arrived) break;
    readyIds.push(r.id);
    held += r.quantity;
  }
  return { readyIds, held, sellable: arrived - held };
}
