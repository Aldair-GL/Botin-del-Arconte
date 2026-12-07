import "server-only";
import { and, asc, count, desc, eq, inArray, min, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  assistantConversations,
  assistantMessages,
  categories,
  incomingShipments,
  locations,
  newsletterSubscribers,
  orderItems,
  orders,
  outboundEmails,
  products,
  productVariants,
  reservations,
  stockLevels,
  variantAvailability,
} from "@/server/db/schema";
import type { Tx } from "./orders";

export const PAGE = 25;

// --- resumen ------------------------------------------------------------------

export async function dashboardCounts() {
  const db = await getDb();
  const [[o], [r], [low], [subs], [mails]] = await Promise.all([
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ["pending", "preparing"])),
    db.select({ n: count() }).from(reservations).where(inArray(reservations.status, ["active", "ready"])),
    db
      .select({ n: count() })
      .from(variantAvailability)
      .where(sql`${variantAvailability.onHand} between 1 and 2`),
    db.select({ n: count() }).from(newsletterSubscribers).where(eq(newsletterSubscribers.status, "confirmed")),
    db.select({ n: count() }).from(outboundEmails).where(sql`${outboundEmails.createdAt} > now() - interval '1 day'`),
  ]);
  return { openOrders: o.n, openReservations: r.n, lowStock: low.n, subscribers: subs.n, emailsToday: mails.n };
}

// --- pedidos ------------------------------------------------------------------

type OrderStatus = (typeof orders.$inferSelect)["status"];

export async function listOrders(status: OrderStatus | null, page: number) {
  const db = await getDb();
  return db
    .select({
      code: orders.code,
      status: orders.status,
      fullName: orders.fullName,
      email: orders.email,
      totalCents: orders.totalCents,
      createdAt: orders.createdAt,
      // con alias y columnas cualificadas: un "id" suelto aquí se resolvería contra la subconsulta
      units: sql<number>`(select coalesce(sum(oi.quantity), 0)::int from ${orderItems} oi where oi.order_id = "orders"."id")`,
      total: sql<number>`count(*) over ()::int`,
    })
    .from(orders)
    .where(status ? eq(orders.status, status) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
}

// --- reservas ------------------------------------------------------------------

type ReservationStatus = (typeof reservations.$inferSelect)["status"];

export async function listReservations(status: ReservationStatus | null, page: number) {
  const db = await getDb();
  return db
    .select({
      code: reservations.code,
      status: reservations.status,
      fullName: reservations.fullName,
      email: reservations.email,
      quantity: reservations.quantity,
      expectedOn: reservations.expectedOn,
      createdAt: reservations.createdAt,
      productName: products.name,
      variantLabel: productVariants.label,
      total: sql<number>`count(*) over ()::int`,
    })
    .from(reservations)
    .innerJoin(productVariants, eq(productVariants.id, reservations.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(status ? eq(reservations.status, status) : undefined)
    .orderBy(desc(reservations.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
}

// --- stock ------------------------------------------------------------------

export async function sellingLocations() {
  const db = await getDb();
  return db
    .select({ id: locations.id, code: locations.code, name: locations.name, kind: locations.kind })
    .from(locations)
    .where(inArray(locations.kind, ["store", "warehouse"]))
    .orderBy(asc(locations.kind), asc(locations.id));
}

export async function listStock(search: string, page: number) {
  const db = await getDb();
  const where = search
    ? sql`(lower(${products.name}) like ${"%" + search.toLowerCase() + "%"} or lower(${productVariants.sku}) like ${"%" + search.toLowerCase() + "%"})`
    : undefined;

  const variants = await db
    .select({
      variantId: productVariants.id,
      sku: productVariants.sku,
      label: productVariants.label,
      productName: products.name,
      productSlug: products.slug,
      onHand: variantAvailability.onHand,
      incoming: variantAvailability.incoming,
      reserved: variantAvailability.reserved,
      total: sql<number>`count(*) over ()::int`,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(variantAvailability, eq(variantAvailability.variantId, productVariants.id))
    .where(where)
    .orderBy(asc(variantAvailability.onHand), asc(products.name), asc(productVariants.position))
    .limit(PAGE)
    .offset((page - 1) * PAGE);

  const ids = variants.map((v) => v.variantId);
  if (ids.length === 0) return { variants: [], levels: [], shipments: [] };

  const [levels, shipments] = await Promise.all([
    db
      .select({ variantId: stockLevels.variantId, locationId: stockLevels.locationId, quantity: stockLevels.quantity })
      .from(stockLevels)
      .where(inArray(stockLevels.variantId, ids)),
    db
      .select({
        id: incomingShipments.id,
        variantId: incomingShipments.variantId,
        quantity: incomingShipments.quantity,
        expectedOn: incomingShipments.expectedOn,
        fromName: locations.name,
      })
      .from(incomingShipments)
      .innerJoin(locations, eq(locations.id, incomingShipments.fromLocationId))
      .where(and(inArray(incomingShipments.variantId, ids), eq(incomingShipments.status, "in_transit")))
      .orderBy(asc(incomingShipments.expectedOn)),
  ]);
  return { variants, levels, shipments };
}

export async function setStockLevel(variantId: number, locationId: number, quantity: number) {
  const db = await getDb();
  await db
    .insert(stockLevels)
    .values({ variantId, locationId, quantity })
    .onConflictDoUpdate({
      target: [stockLevels.variantId, stockLevels.locationId],
      set: { quantity, updatedAt: new Date() },
    });
}

export async function isSellingLocation(locationId: number) {
  const db = await getDb();
  const [row] = await db
    .select({ id: locations.id })
    .from(locations)
    .where(and(eq(locations.id, locationId), inArray(locations.kind, ["store", "warehouse"])));
  return Boolean(row);
}

export async function lockShipment(tx: Tx, id: number) {
  const [row] = await tx
    .select({
      id: incomingShipments.id,
      variantId: incomingShipments.variantId,
      toLocationId: incomingShipments.toLocationId,
      quantity: incomingShipments.quantity,
      status: incomingShipments.status,
    })
    .from(incomingShipments)
    .where(eq(incomingShipments.id, id))
    .for("update");
  return row ?? null;
}

export async function markShipmentReceived(tx: Tx, id: number) {
  await tx.update(incomingShipments).set({ status: "received" }).where(eq(incomingShipments.id, id));
}

// --- productos ------------------------------------------------------------------

type ProductStatus = (typeof products.$inferSelect)["status"];

export async function listProducts(search: string, page: number) {
  const db = await getDb();
  return db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      status: products.status,
      category: categories.name,
      variants: count(productVariants.id),
      fromCents: min(productVariants.priceCents),
      total: sql<number>`count(*) over ()::int`,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(productVariants, eq(productVariants.productId, products.id))
    .where(search ? sql`lower(${products.name}) like ${"%" + search.toLowerCase() + "%"}` : undefined)
    .groupBy(products.id, categories.name)
    .orderBy(asc(products.name))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
}

export async function findProductForAdmin(id: number) {
  const db = await getDb();
  const [product] = await db
    .select({ id: products.id, name: products.name, slug: products.slug, status: products.status })
    .from(products)
    .where(eq(products.id, id));
  if (!product) return null;
  const variants = await db
    .select({
      id: productVariants.id,
      sku: productVariants.sku,
      label: productVariants.label,
      priceCents: productVariants.priceCents,
      compareAtCents: productVariants.compareAtCents,
      active: productVariants.active,
    })
    .from(productVariants)
    .where(eq(productVariants.productId, id))
    .orderBy(asc(productVariants.position));
  return { ...product, variants };
}

export async function setProductStatus(id: number, status: ProductStatus) {
  const db = await getDb();
  await db.update(products).set({ status, updatedAt: new Date() }).where(eq(products.id, id));
}

export async function setVariantPrice(variantId: number, priceCents: number, compareAtCents: number | null) {
  const db = await getDb();
  await db.update(productVariants).set({ priceCents, compareAtCents }).where(eq(productVariants.id, variantId));
}

// --- boletín y correos ------------------------------------------------------------------

export async function listSubscribers(page: number) {
  const db = await getDb();
  return db
    .select({
      email: newsletterSubscribers.email,
      status: newsletterSubscribers.status,
      interests: newsletterSubscribers.interests,
      createdAt: newsletterSubscribers.createdAt,
      confirmedAt: newsletterSubscribers.confirmedAt,
      total: sql<number>`count(*) over ()::int`,
    })
    .from(newsletterSubscribers)
    .orderBy(desc(newsletterSubscribers.createdAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
}

export async function listEmails(limit = 40) {
  const db = await getDb();
  return db
    .select({
      toEmail: outboundEmails.toEmail,
      template: outboundEmails.template,
      subject: outboundEmails.subject,
      status: outboundEmails.status,
      error: outboundEmails.error,
      createdAt: outboundEmails.createdAt,
    })
    .from(outboundEmails)
    .orderBy(desc(outboundEmails.createdAt))
    .limit(limit);
}

// --- asistente ------------------------------------------------------------------

export async function listConversations(page: number) {
  const db = await getDb();
  return db
    .select({
      id: assistantConversations.id,
      mode: assistantConversations.mode,
      startedAt: assistantConversations.startedAt,
      lastMessageAt: assistantConversations.lastMessageAt,
      messages: sql<number>`(select count(*)::int from ${assistantMessages} m where m.conversation_id = "assistant_conversations"."id")`,
      total: sql<number>`count(*) over ()::int`,
    })
    .from(assistantConversations)
    .orderBy(desc(assistantConversations.lastMessageAt))
    .limit(PAGE)
    .offset((page - 1) * PAGE);
}

export async function findConversation(id: string) {
  const db = await getDb();
  const [conv] = await db.select().from(assistantConversations).where(eq(assistantConversations.id, id));
  if (!conv) return null;
  const messages = await db
    .select({
      role: assistantMessages.role,
      content: assistantMessages.content,
      toolName: assistantMessages.toolName,
      toolInput: assistantMessages.toolInput,
      createdAt: assistantMessages.createdAt,
    })
    .from(assistantMessages)
    .where(eq(assistantMessages.conversationId, id))
    .orderBy(asc(assistantMessages.createdAt), asc(assistantMessages.id));
  return { ...conv, messages };
}
