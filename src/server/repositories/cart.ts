import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { cartItems, carts, productImages, products, productVariants, variantAvailability } from "@/server/db/schema";

export async function cartExists(cartId: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select({ id: carts.id }).from(carts).where(eq(carts.id, cartId)).limit(1);
  return Boolean(row);
}

export async function createCart(): Promise<string> {
  const db = await getDb();
  const [row] = await db.insert(carts).values({}).returning({ id: carts.id });
  return row.id;
}

export async function findCartLines(cartId: string) {
  const db = await getDb();
  return db
    .select({
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      sku: productVariants.sku,
      variantLabel: productVariants.label,
      unitPriceCents: productVariants.priceCents,
      variantActive: productVariants.active,
      productSlug: products.slug,
      productName: products.name,
      productActive: sql<boolean>`${products.status} = 'active'`,
      rarity: products.rarity,
      variantCount: sql<number>`(select count(*)::int from ${productVariants} pv where pv.product_id = ${products.id} and pv.active)`,
      onHand: sql<number>`coalesce(${variantAvailability.onHand}, 0)`,
      cover: sql<string | null>`(select pi.src from ${productImages} pi where pi.product_id = ${products.id} order by pi.position limit 1)`,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .leftJoin(variantAvailability, eq(variantAvailability.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId))
    .orderBy(asc(products.name));
}

export async function findVariantForCart(variantId: number) {
  const db = await getDb();
  const [row] = await db
    .select({
      id: productVariants.id,
      onHand: variantAvailability.onHand,
      productName: products.name,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(variantAvailability, eq(variantAvailability.variantId, productVariants.id))
    .where(and(eq(productVariants.id, variantId), eq(productVariants.active, true), eq(products.status, "active")))
    .limit(1);
  return row ?? null;
}

export async function getLineQuantity(cartId: string, variantId: number): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .select({ quantity: cartItems.quantity })
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId)))
    .limit(1);
  return row?.quantity ?? 0;
}

export async function upsertLine(cartId: string, variantId: number, quantity: number) {
  const db = await getDb();
  await db
    .insert(cartItems)
    .values({ cartId, variantId, quantity })
    .onConflictDoUpdate({ target: [cartItems.cartId, cartItems.variantId], set: { quantity } });
  await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cartId));
}

export async function deleteLine(cartId: string, variantId: number) {
  const db = await getDb();
  await db.delete(cartItems).where(and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId)));
}
