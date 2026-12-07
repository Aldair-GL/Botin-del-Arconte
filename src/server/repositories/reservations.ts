import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  incomingShipments,
  locations,
  products,
  productVariants,
  reservationEvents,
  reservations,
  stockLevels,
} from "@/server/db/schema";
import type { Tx } from "./orders";

// Una reserva a la vez por variante: el bloqueo de la fila de la variante pone en fila
// a dos personas que intentan llevarse las últimas unidades de camino.
export async function lockVariant(tx: Tx, variantId: number) {
  const [row] = await tx
    .select({
      id: productVariants.id,
      active: productVariants.active,
      label: productVariants.label,
      productName: products.name,
      productSlug: products.slug,
      productStatus: products.status,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(productVariants.id, variantId))
    .for("update", { of: productVariants });
  return row ?? null;
}

export async function unitsOnHand(tx: Tx, variantId: number): Promise<number> {
  const [row] = await tx
    .select({ total: sql<number>`coalesce(sum(${stockLevels.quantity}), 0)::int` })
    .from(stockLevels)
    .innerJoin(locations, eq(locations.id, stockLevels.locationId))
    .where(and(eq(stockLevels.variantId, variantId), inArray(locations.kind, ["store", "warehouse"])));
  return row.total;
}

export async function incomingBatches(tx: Tx, variantId: number) {
  const rows = await tx
    .select({
      fromLocationId: incomingShipments.fromLocationId,
      expectedOn: incomingShipments.expectedOn,
      quantity: incomingShipments.quantity,
    })
    .from(incomingShipments)
    .where(and(eq(incomingShipments.variantId, variantId), eq(incomingShipments.status, "in_transit")))
    .orderBy(asc(incomingShipments.expectedOn), asc(incomingShipments.id));
  return rows;
}

export async function unitsReserved(tx: Tx, variantId: number): Promise<number> {
  const [row] = await tx
    .select({ total: sql<number>`coalesce(sum(${reservations.quantity}), 0)::int` })
    .from(reservations)
    .where(and(eq(reservations.variantId, variantId), inArray(reservations.status, ["active", "ready"])));
  return row.total;
}

export async function insertReservation(tx: Tx, values: typeof reservations.$inferInsert) {
  const [row] = await tx
    .insert(reservations)
    .values(values)
    .onConflictDoNothing({ target: reservations.code })
    .returning({ id: reservations.id });
  return row?.id ?? null;
}

export async function insertReservationEvent(tx: Tx, values: typeof reservationEvents.$inferInsert) {
  await tx.insert(reservationEvents).values(values);
}

const lockedColumns = {
  id: reservations.id,
  code: reservations.code,
  status: reservations.status,
  variantId: reservations.variantId,
  quantity: reservations.quantity,
  email: reservations.email,
  fullName: reservations.fullName,
};

export async function findReservationForUpdateByCode(tx: Tx, code: string) {
  const [row] = await tx.select(lockedColumns).from(reservations).where(eq(reservations.code, code)).for("update");
  return row ?? null;
}

// Reservas activas de una variante, de la más antigua a la más nueva (así se reparten al llegar el envío).
export async function lockActiveReservations(tx: Tx, variantId: number) {
  return tx
    .select(lockedColumns)
    .from(reservations)
    .where(and(eq(reservations.variantId, variantId), eq(reservations.status, "active")))
    .orderBy(asc(reservations.createdAt), asc(reservations.id))
    .for("update");
}

export async function findReservationForUpdate(tx: Tx, tokenHash: string) {
  const [row] = await tx
    .select(lockedColumns)
    .from(reservations)
    .where(eq(reservations.accessTokenHash, tokenHash))
    .for("update");
  return row ?? null;
}

export async function setReservationStatus(tx: Tx, id: number, status: typeof reservations.$inferSelect.status) {
  await tx.update(reservations).set({ status, updatedAt: new Date() }).where(eq(reservations.id, id));
}

export async function findReservationByTokenHash(tokenHash: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      fullName: reservations.fullName,
      email: reservations.email,
      quantity: reservations.quantity,
      expectedOn: reservations.expectedOn,
      createdAt: reservations.createdAt,
      productName: products.name,
      productSlug: products.slug,
      variantLabel: productVariants.label,
      priceCents: productVariants.priceCents,
      originName: locations.name,
      originKind: locations.kind,
    })
    .from(reservations)
    .innerJoin(productVariants, eq(productVariants.id, reservations.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(locations, eq(locations.id, reservations.originLocationId))
    .where(eq(reservations.accessTokenHash, tokenHash))
    .limit(1);
  if (!row) return null;

  const events = await db
    .select({
      toStatus: reservationEvents.toStatus,
      note: reservationEvents.note,
      createdAt: reservationEvents.createdAt,
    })
    .from(reservationEvents)
    .where(eq(reservationEvents.reservationId, row.id))
    .orderBy(asc(reservationEvents.createdAt), asc(reservationEvents.id));

  return { ...row, events };
}
