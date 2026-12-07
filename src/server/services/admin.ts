import "server-only";
import { getDb } from "@/server/db";
import { DomainError } from "@/server/errors";
import * as adminRepo from "@/server/repositories/admin";
import * as orderRepo from "@/server/repositories/orders";
import * as resRepo from "@/server/repositories/reservations";
import { sendEmail } from "./email";
import { canTransition, ORDER_STATUS_LABEL, type OrderStatus } from "./order-status";
import { returnOrderStock } from "./orders";
import { canTransitionReservation, type ReservationStatus, splitArrival } from "./reservation-rules";
import { releaseHeldUnits } from "./reservations";

const SIGN = "— El Botín del Arconte (tienda de demostración)";

// --- pedidos ------------------------------------------------------------------

export async function adminSetOrderStatus(code: string, to: OrderStatus, note: string | null): Promise<void> {
  const db = await getDb();
  const changed = await db.transaction(async (tx) => {
    const order = await orderRepo.findOrderForUpdateByCode(tx, code);
    if (!order) throw new DomainError("not_found", "No existe ese pedido.");
    const from = order.status as OrderStatus;
    if (!canTransition(from, to)) {
      throw new DomainError("not_allowed", `Un pedido «${ORDER_STATUS_LABEL[from]}» no puede pasar a «${ORDER_STATUS_LABEL[to]}».`);
    }
    if (to === "cancelled") await returnOrderStock(tx, order.id);
    await orderRepo.setOrderStatus(tx, order.id, to);
    await orderRepo.insertOrderEvent(tx, { orderId: order.id, fromStatus: from, toStatus: to, actor: "admin", note });
    return order;
  });

  // solo se avisa de lo que le importa al cliente
  if (to === "shipped" || to === "cancelled") {
    await sendEmail({
      to: changed.email,
      template: "order_status",
      subject: to === "shipped" ? `Tu pedido ${code} ha salido` : `Hemos cancelado tu pedido ${code}`,
      text: [
        `Hola, ${changed.fullName}:`,
        "",
        to === "shipped"
          ? `Tu pedido ${code} ya ha salido del desván (de mentira: es una tienda de demostración).`
          : `Hemos tenido que cancelar tu pedido ${code}.${note ? ` Motivo: ${note}` : ""} No se ha cobrado nada.`,
        "",
        SIGN,
      ].join("\n"),
    });
  }
}

// --- reservas ------------------------------------------------------------------

// Desde el panel no se pasa a "lista" a mano: eso ocurre al recibir el envío, que es
// cuando de verdad hay unidades que apartar.
const ADMIN_RESERVATION_TARGETS: ReservationStatus[] = ["completed", "cancelled", "expired"];

export function adminReservationTargets(from: ReservationStatus): ReservationStatus[] {
  return ADMIN_RESERVATION_TARGETS.filter((to) => canTransitionReservation(from, to));
}

export async function adminSetReservationStatus(code: string, to: ReservationStatus): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const r = await resRepo.findReservationForUpdateByCode(tx, code);
    if (!r) throw new DomainError("not_found", "No existe esa reserva.");
    if (!adminReservationTargets(r.status as ReservationStatus).includes(to)) {
      throw new DomainError("not_allowed", "Ese cambio de estado no tiene sentido para esta reserva.");
    }
    if (to === "cancelled" || to === "expired") await releaseHeldUnits(tx, r);
    await resRepo.setReservationStatus(tx, r.id, to);
    await resRepo.insertReservationEvent(tx, { reservationId: r.id, fromStatus: r.status, toStatus: to, actor: "admin" });
  });
}

// --- stock ------------------------------------------------------------------

export const MAX_STOCK = 9_999;

export async function adminSetStock(variantId: number, locationId: number, quantity: number): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_STOCK) {
    throw new DomainError("invalid", `La cantidad tiene que ser un número entero entre 0 y ${MAX_STOCK}.`);
  }
  if (!(await adminRepo.isSellingLocation(locationId))) throw new DomainError("invalid", "Ese sitio no guarda stock.");
  await adminRepo.setStockLevel(variantId, locationId, quantity);
}

// Llega un envío: se aparta lo de las reservas activas (por orden) y el resto entra en stock.
export async function receiveShipment(shipmentId: number): Promise<{ ready: number; sellable: number }> {
  const db = await getDb();
  const result = await db.transaction(async (tx) => {
    const shipment = await adminRepo.lockShipment(tx, shipmentId);
    if (!shipment) throw new DomainError("not_found", "No existe ese envío.");
    if (shipment.status !== "in_transit") throw new DomainError("not_allowed", "Ese envío ya estaba recibido o cancelado.");

    const active = await resRepo.lockActiveReservations(tx, shipment.variantId);
    const { readyIds, sellable } = splitArrival(active, shipment.quantity);

    for (const id of readyIds) {
      await resRepo.setReservationStatus(tx, id, "ready");
      await resRepo.insertReservationEvent(tx, {
        reservationId: id,
        fromStatus: "active",
        toStatus: "ready",
        actor: "system",
        note: "Ha llegado el envío",
      });
    }
    if (sellable > 0) await orderRepo.returnStock(tx, shipment.variantId, shipment.toLocationId, sellable);
    await adminRepo.markShipmentReceived(tx, shipment.id);

    return { ready: active.filter((r) => readyIds.includes(r.id)), sellable };
  });

  for (const r of result.ready) {
    await sendEmail({
      to: r.email,
      template: "reservation_ready",
      subject: `Tu reserva ${r.code} ya está en el mostrador`,
      text: [`Hola, ${r.fullName}:`, "", `Ha llegado lo que reservaste (${r.code}). Te lo guardamos en el mostrador.`, "", SIGN].join("\n"),
    });
  }
  return { ready: result.ready.length, sellable: result.sellable };
}

// --- productos ------------------------------------------------------------------

export async function adminSetPrice(variantId: number, priceCents: number, compareAtCents: number | null): Promise<void> {
  if (!Number.isInteger(priceCents) || priceCents < 1 || priceCents > 100_000_00) {
    throw new DomainError("invalid", "Precio no válido.");
  }
  if (compareAtCents !== null && (!Number.isInteger(compareAtCents) || compareAtCents <= priceCents)) {
    throw new DomainError("invalid", "El precio «antes» tiene que ser mayor que el actual (o quedarse vacío).");
  }
  await adminRepo.setVariantPrice(variantId, priceCents, compareAtCents);
}
