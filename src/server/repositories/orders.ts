import "server-only";
import { and, asc, eq, inArray, type SQL, sql } from "drizzle-orm";
import type { Db } from "@/server/db";
import { getDb } from "@/server/db";
import {
  cartItems,
  locations,
  orderEvents,
  orderItems,
  orders,
  products,
  productVariants,
  stockLevels,
} from "@/server/db/schema";

// Tipo de la transacción de Drizzle (sirve igual para Neon y PGlite)
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function lockCartLines(tx: Tx, cartId: string) {
  return tx
    .select({
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      sku: productVariants.sku,
      variantLabel: productVariants.label,
      unitPriceCents: productVariants.priceCents,
      variantActive: productVariants.active,
      productName: products.name,
      productStatus: products.status,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(cartItems.cartId, cartId))
    .orderBy(asc(cartItems.variantId))
    .for("update", { of: cartItems });
}

// Bloquea las filas de stock en orden fijo (variante, ubicación) para que dos pedidos
// simultáneos no se esperen el uno al otro en círculo.
export async function lockStock(tx: Tx, variantIds: number[]) {
  return tx
    .select({
      variantId: stockLevels.variantId,
      locationId: stockLevels.locationId,
      quantity: stockLevels.quantity,
      kind: locations.kind,
    })
    .from(stockLevels)
    .innerJoin(locations, eq(locations.id, stockLevels.locationId))
    .where(and(inArray(stockLevels.variantId, variantIds), inArray(locations.kind, ["store", "warehouse"])))
    .orderBy(asc(stockLevels.variantId), asc(stockLevels.locationId))
    .for("update", { of: stockLevels });
}

export async function takeStock(tx: Tx, variantId: number, locationId: number, take: number) {
  const result = await tx
    .update(stockLevels)
    .set({ quantity: sql`${stockLevels.quantity} - ${take}`, updatedAt: new Date() })
    .where(
      and(
        eq(stockLevels.variantId, variantId),
        eq(stockLevels.locationId, locationId),
        sql`${stockLevels.quantity} >= ${take}`,
      ),
    )
    .returning({ quantity: stockLevels.quantity });
  if (result.length !== 1) throw new Error(`No se pudo descontar stock de ${variantId}@${locationId}`);
}

export async function mainStoreId(tx: Tx): Promise<number> {
  const [row] = await tx
    .select({ id: locations.id })
    .from(locations)
    .where(eq(locations.kind, "store"))
    .orderBy(asc(locations.id))
    .limit(1);
  if (!row) throw new Error("No hay ninguna tienda dada de alta");
  return row.id;
}

export async function returnStock(tx: Tx, variantId: number, locationId: number, quantity: number) {
  await tx
    .insert(stockLevels)
    .values({ variantId, locationId, quantity })
    .onConflictDoUpdate({
      target: [stockLevels.variantId, stockLevels.locationId],
      set: { quantity: sql`${stockLevels.quantity} + ${quantity}`, updatedAt: new Date() },
    });
}

export async function insertOrder(tx: Tx, values: typeof orders.$inferInsert) {
  const [row] = await tx
    .insert(orders)
    .values(values)
    .onConflictDoNothing({ target: orders.code })
    .returning({ id: orders.id });
  return row?.id ?? null;
}

export async function insertOrderItems(tx: Tx, items: (typeof orderItems.$inferInsert)[]) {
  await tx.insert(orderItems).values(items);
}

export async function insertOrderEvent(tx: Tx, event: typeof orderEvents.$inferInsert) {
  await tx.insert(orderEvents).values(event);
}

export async function emptyCart(tx: Tx, cartId: string) {
  await tx.delete(cartItems).where(eq(cartItems.cartId, cartId));
}

const orderColumns = {
  id: orders.id,
  code: orders.code,
  email: orders.email,
  fullName: orders.fullName,
  line1: orders.line1,
  line2: orders.line2,
  city: orders.city,
  province: orders.province,
  postalCode: orders.postalCode,
  status: orders.status,
  subtotalCents: orders.subtotalCents,
  shippingCents: orders.shippingCents,
  totalCents: orders.totalCents,
  createdAt: orders.createdAt,
};

export async function findOrderForUpdate(tx: Tx, tokenHash: string) {
  const [row] = await tx
    .select({ id: orders.id, code: orders.code, status: orders.status })
    .from(orders)
    .where(eq(orders.accessTokenHash, tokenHash))
    .for("update")
    .limit(1);
  return row ?? null;
}

export async function setOrderStatus(tx: Tx, orderId: number, status: (typeof orders.$inferSelect)["status"]) {
  await tx.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, orderId));
}

export async function findOrderItemsForRestock(tx: Tx, orderId: number) {
  return tx
    .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));
}

async function withDetails(order: Awaited<ReturnType<typeof findOrderBy>>) {
  if (!order) return null;
  const db = await getDb();
  const [items, events] = await Promise.all([
    db
      .select({
        productName: orderItems.productName,
        variantLabel: orderItems.variantLabel,
        sku: orderItems.sku,
        unitPriceCents: orderItems.unitPriceCents,
        quantity: orderItems.quantity,
        productSlug: products.slug,
      })
      .from(orderItems)
      .innerJoin(productVariants, eq(productVariants.id, orderItems.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.id)),
    db
      .select({ toStatus: orderEvents.toStatus, actor: orderEvents.actor, note: orderEvents.note, createdAt: orderEvents.createdAt })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
  ]);
  return { ...order, items, events };
}

async function findOrderBy(where: SQL) {
  const db = await getDb();
  const [row] = await db.select(orderColumns).from(orders).where(where).limit(1);
  return row ?? null;
}

export async function findOrderByTokenHash(tokenHash: string) {
  return withDetails(await findOrderBy(eq(orders.accessTokenHash, tokenHash)));
}

export async function findOrderByCode(code: string) {
  return withDetails(await findOrderBy(eq(orders.code, code)));
}

export async function findOrderForUpdateByCode(tx: Tx, code: string) {
  const [row] = await tx
    .select({ id: orders.id, code: orders.code, status: orders.status, email: orders.email, fullName: orders.fullName })
    .from(orders)
    .where(eq(orders.code, code))
    .for("update");
  return row ?? null;
}

// Para "Mis pedidos": el pedido solo sale si es de esa cuenta.
export async function findOrderByCodeForCustomer(code: string, customerId: string) {
  return withDetails(await findOrderBy(and(eq(orders.code, code), eq(orders.customerId, customerId))!));
}

export async function findOrderForUpdateByCustomer(tx: Tx, code: string, customerId: string) {
  const [row] = await tx
    .select({ id: orders.id, code: orders.code, status: orders.status })
    .from(orders)
    .where(and(eq(orders.code, code), eq(orders.customerId, customerId)))
    .for("update");
  return row ?? null;
}

export async function findOrderByCodeAndEmail(code: string, email: string) {
  const order = await findOrderBy(eq(orders.code, code));
  // el correo se compara sin mayúsculas; si no coincide, es como si no existiera
  if (!order || order.email.toLowerCase() !== email.toLowerCase()) return null;
  return withDetails(order);
}
