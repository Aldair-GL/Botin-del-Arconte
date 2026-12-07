import "server-only";
import { and, asc, desc, eq, gt, isNull, min, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  accountTokens,
  addresses,
  customers,
  newsletterSubscribers,
  orders,
  productImages,
  products,
  productVariants,
  reservations,
  wishlistItems,
  wishlists,
} from "@/server/db/schema";
import type { AddressInput } from "@/server/validation/accounts";

const lowerEmail = (email: string) => sql`lower(${customers.email}) = ${email.toLowerCase()}`;

export async function findCustomerByEmail(email: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      id: customers.id,
      email: customers.email,
      name: customers.name,
      passwordHash: customers.passwordHash,
      emailVerifiedAt: customers.emailVerifiedAt,
    })
    .from(customers)
    .where(lowerEmail(email))
    .limit(1);
  return row ?? null;
}

export async function findCustomerById(id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ id: customers.id, email: customers.email, name: customers.name, passwordHash: customers.passwordHash })
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  return row ?? null;
}

// null si el correo ya existe (choque con el índice único sobre lower(email))
export async function insertCustomer(values: { email: string; name: string; passwordHash: string }) {
  const db = await getDb();
  const result = await db.execute(sql`
    insert into customers (email, name, password_hash)
    values (${values.email}, ${values.name}, ${values.passwordHash})
    on conflict (lower(email)) do nothing
    returning id
  `);
  // Neon y PGlite devuelven los dos { rows }
  return (result as unknown as { rows: { id: string }[] }).rows[0]?.id ?? null;
}

export async function setPasswordHash(customerId: string, passwordHash: string) {
  const db = await getDb();
  await db.update(customers).set({ passwordHash }).where(eq(customers.id, customerId));
}

export async function setName(customerId: string, name: string) {
  const db = await getDb();
  await db.update(customers).set({ name }).where(eq(customers.id, customerId));
}

export async function deleteCustomer(customerId: string) {
  const db = await getDb();
  // pedidos y reservas se quedan (con customer_id a null) porque son historial de la tienda
  await db.delete(customers).where(eq(customers.id, customerId));
}

// --- enlaces de un solo uso ---------------------------------------------------

type Purpose = "verify_email" | "reset_password";

export async function insertAccountToken(customerId: string, purpose: Purpose, tokenHash: string, expiresAt: Date) {
  const db = await getDb();
  // un enlace vivo por propósito: al pedir otro, el anterior deja de valer
  await db
    .delete(accountTokens)
    .where(and(eq(accountTokens.customerId, customerId), eq(accountTokens.purpose, purpose), isNull(accountTokens.usedAt)));
  await db.insert(accountTokens).values({ tokenHash, customerId, purpose, expiresAt });
}

export async function findLiveToken(tokenHash: string, purpose: Purpose) {
  const db = await getDb();
  const [row] = await db
    .select({ customerId: accountTokens.customerId })
    .from(accountTokens)
    .where(
      and(
        eq(accountTokens.tokenHash, tokenHash),
        eq(accountTokens.purpose, purpose),
        isNull(accountTokens.usedAt),
        gt(accountTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return row ?? null;
}

// Gasta el enlace: si dos peticiones llegan a la vez, solo una consigue la fila.
export async function useToken(tokenHash: string, purpose: Purpose) {
  const db = await getDb();
  const [row] = await db
    .update(accountTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(accountTokens.tokenHash, tokenHash),
        eq(accountTokens.purpose, purpose),
        isNull(accountTokens.usedAt),
        gt(accountTokens.expiresAt, new Date()),
      ),
    )
    .returning({ customerId: accountTokens.customerId });
  return row ?? null;
}

// Verificar el correo y traerse lo que esa persona hizo como invitada con el mismo correo.
export async function markVerifiedAndLink(customerId: string) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [c] = await tx
      .update(customers)
      .set({ emailVerifiedAt: new Date() })
      .where(eq(customers.id, customerId))
      .returning({ email: customers.email });
    if (!c) return { orders: 0, reservations: 0 };
    const same = (col: typeof orders.email | typeof reservations.email) => sql`lower(${col}) = ${c.email.toLowerCase()}`;

    const o = await tx
      .update(orders)
      .set({ customerId })
      .where(and(isNull(orders.customerId), same(orders.email)))
      .returning({ id: orders.id });
    const r = await tx
      .update(reservations)
      .set({ customerId })
      .where(and(isNull(reservations.customerId), same(reservations.email)))
      .returning({ id: reservations.id });
    await tx
      .update(newsletterSubscribers)
      .set({ customerId })
      .where(and(isNull(newsletterSubscribers.customerId), sql`lower(${newsletterSubscribers.email}) = ${c.email.toLowerCase()}`));
    return { orders: o.length, reservations: r.length };
  });
}

// --- historial ------------------------------------------------------------------

export async function listOrders(customerId: string) {
  const db = await getDb();
  return db
    .select({ code: orders.code, status: orders.status, totalCents: orders.totalCents, createdAt: orders.createdAt })
    .from(orders)
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt))
    .limit(50);
}

export async function listReservations(customerId: string) {
  const db = await getDb();
  return db
    .select({
      code: reservations.code,
      status: reservations.status,
      quantity: reservations.quantity,
      expectedOn: reservations.expectedOn,
      productName: products.name,
      productSlug: products.slug,
    })
    .from(reservations)
    .innerJoin(productVariants, eq(productVariants.id, reservations.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(reservations.customerId, customerId))
    .orderBy(desc(reservations.createdAt))
    .limit(50);
}

// --- direcciones ------------------------------------------------------------------

export const MAX_ADDRESSES = 5;

export async function listAddresses(customerId: string) {
  const db = await getDb();
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.customerId, customerId))
    .orderBy(desc(addresses.isDefault), asc(addresses.id));
}

export async function insertAddress(customerId: string, input: AddressInput) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(addresses)
      .where(eq(addresses.customerId, customerId));
    if (n >= MAX_ADDRESSES) return false;
    // la primera que se guarda queda como principal
    await tx.insert(addresses).values({ ...input, customerId, isDefault: n === 0 });
    return true;
  });
}

export async function deleteAddress(customerId: string, id: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [gone] = await tx
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.customerId, customerId)))
      .returning({ isDefault: addresses.isDefault });
    if (gone?.isDefault) {
      // si se borra la principal, pasa a serlo la más antigua que quede
      const [next] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(eq(addresses.customerId, customerId))
        .orderBy(asc(addresses.id))
        .limit(1);
      if (next) await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, next.id));
    }
  });
}

export async function setDefaultAddress(customerId: string, id: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [mine] = await tx
      .select({ id: addresses.id })
      .from(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.customerId, customerId)));
    if (!mine) return;
    // primero se quita la actual: el índice único no deja dos principales ni un instante
    await tx.update(addresses).set({ isDefault: false }).where(and(eq(addresses.customerId, customerId), eq(addresses.isDefault, true)));
    await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, id));
  });
}

export async function findDefaultAddress(customerId: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(addresses)
    .where(and(eq(addresses.customerId, customerId), eq(addresses.isDefault, true)))
    .limit(1);
  return row ?? null;
}

// --- lista de deseos ------------------------------------------------------------------

async function wishlistId(customerId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .insert(wishlists)
    .values({ customerId })
    .onConflictDoUpdate({ target: wishlists.customerId, set: { customerId } })
    .returning({ id: wishlists.id });
  return row.id;
}

export async function toggleWish(customerId: string, productId: number): Promise<boolean> {
  const db = await getDb();
  const id = await wishlistId(customerId);
  const removed = await db
    .delete(wishlistItems)
    .where(and(eq(wishlistItems.wishlistId, id), eq(wishlistItems.productId, productId)))
    .returning({ productId: wishlistItems.productId });
  if (removed.length) return false;
  await db.insert(wishlistItems).values({ wishlistId: id, productId }).onConflictDoNothing();
  return true;
}

export async function isWished(customerId: string, productId: number): Promise<boolean> {
  const db = await getDb();
  const [row] = await db
    .select({ productId: wishlistItems.productId })
    .from(wishlistItems)
    .innerJoin(wishlists, eq(wishlists.id, wishlistItems.wishlistId))
    .where(and(eq(wishlists.customerId, customerId), eq(wishlistItems.productId, productId)))
    .limit(1);
  return Boolean(row);
}

export async function listWishes(customerId: string) {
  const db = await getDb();
  return db
    .select({
      productId: products.id,
      name: products.name,
      slug: products.slug,
      fromCents: min(productVariants.priceCents),
      cover: sql<string | null>`(select ${productImages.src} from ${productImages} where ${productImages.productId} = ${products.id} order by ${productImages.position} limit 1)`,
    })
    .from(wishlistItems)
    .innerJoin(wishlists, eq(wishlists.id, wishlistItems.wishlistId))
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .innerJoin(productVariants, and(eq(productVariants.productId, products.id), eq(productVariants.active, true)))
    .where(eq(wishlists.customerId, customerId))
    .groupBy(products.id, wishlistItems.addedAt)
    .orderBy(desc(wishlistItems.addedAt));
}

export async function productIdBySlug(slug: string) {
  const db = await getDb();
  const [row] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1);
  return row?.id ?? null;
}

// --- boletín desde la cuenta ----------------------------------------------------------

export async function newsletterStatus(email: string) {
  const db = await getDb();
  const [row] = await db
    .select({ status: newsletterSubscribers.status })
    .from(newsletterSubscribers)
    .where(sql`lower(${newsletterSubscribers.email}) = ${email.toLowerCase()}`)
    .limit(1);
  return row?.status ?? null;
}

// Con el correo ya verificado no hace falta otra confirmación por correo.
export async function subscribeVerified(customerId: string, email: string) {
  const db = await getDb();
  await db.execute(sql`
    insert into newsletter_subscribers (email, customer_id, status, confirmed_at)
    values (${email}, ${customerId}, 'confirmed', now())
    on conflict (lower(email)) do update set
      status = 'confirmed', customer_id = excluded.customer_id, confirmed_at = now(),
      unsubscribed_at = null, confirm_token_hash = null
  `);
}

export async function unsubscribeEmail(email: string) {
  const db = await getDb();
  await db
    .update(newsletterSubscribers)
    .set({ status: "unsubscribed", unsubscribedAt: new Date(), confirmTokenHash: null })
    .where(sql`lower(${newsletterSubscribers.email}) = ${email.toLowerCase()}`);
}
