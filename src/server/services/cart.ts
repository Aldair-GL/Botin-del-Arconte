import "server-only";
import { DomainError } from "@/server/errors";
import * as repo from "@/server/repositories/cart";
import { cartIdSchema } from "@/server/validation/orders";
import { computeTotals, MAX_UNITS_PER_LINE, type Totals } from "./pricing";

export type CartLine = {
  variantId: number;
  sku: string;
  productSlug: string;
  productName: string;
  // solo se enseña si el producto tiene más de una variante
  variantLabel: string | null;
  rarity: "common" | "rare" | "epic";
  cover: string | null;
  unitPriceCents: number;
  quantity: number;
  maxQuantity: number;
  problem: "unavailable" | "not_enough" | null;
};

export type Cart = { id: string | null; lines: CartLine[]; totals: Totals; units: number };

const EMPTY: Cart = {
  id: null,
  lines: [],
  totals: computeTotals([]),
  units: 0,
};

// Un id de carrito que viene de una cookie no es de fiar: si no tiene forma de UUID ni se consulta.
export function parseCartId(value: string | undefined | null): string | null {
  if (!value) return null;
  return cartIdSchema.safeParse(value).success ? value : null;
}

export async function getCart(cartId: string | null): Promise<Cart> {
  if (!cartId) return EMPTY;
  const rows = await repo.findCartLines(cartId);
  if (rows.length === 0) return { ...EMPTY, id: cartId };

  const lines: CartLine[] = rows.map((r) => {
    const available = r.productActive && r.variantActive ? r.onHand : 0;
    return {
      variantId: r.variantId,
      sku: r.sku,
      productSlug: r.productSlug,
      productName: r.productName,
      variantLabel: r.variantCount > 1 ? r.variantLabel : null,
      rarity: r.rarity,
      cover: r.cover,
      unitPriceCents: r.unitPriceCents,
      quantity: r.quantity,
      maxQuantity: Math.min(available, MAX_UNITS_PER_LINE),
      problem: available === 0 ? "unavailable" : available < r.quantity ? "not_enough" : null,
    };
  });

  // solo cuenta para el total lo que se puede comprar de verdad
  const buyable = lines
    .filter((l) => l.problem !== "unavailable")
    .map((l) => ({ unitPriceCents: l.unitPriceCents, quantity: Math.min(l.quantity, l.maxQuantity) }));

  return {
    id: cartId,
    lines,
    totals: computeTotals(buyable),
    units: lines.reduce((s, l) => s + l.quantity, 0),
  };
}

// Devuelve el id del carrito (nuevo si no había) para que la capa HTTP lo guarde en la cookie.
export async function addToCart(cartId: string | null, variantId: number, quantity = 1): Promise<string> {
  if (!Number.isInteger(quantity) || quantity < 1) throw new DomainError("invalid", "Cantidad no válida.");

  const variant = await repo.findVariantForCart(variantId);
  if (!variant) throw new DomainError("not_found", "Ese producto ya no está en el catálogo.");

  const id = cartId && (await repo.cartExists(cartId)) ? cartId : await repo.createCart();
  const current = await repo.getLineQuantity(id, variantId);
  const wanted = current + quantity;
  const max = Math.min(variant.onHand, MAX_UNITS_PER_LINE);

  if (max === 0) {
    throw new DomainError("out_of_stock", `No nos queda «${variant.productName}». Si viene de camino, puedes reservarlo.`);
  }
  if (wanted > max) {
    if (current < max) await repo.upsertLine(id, variantId, max);
    throw new DomainError(
      "out_of_stock",
      max === MAX_UNITS_PER_LINE
        ? `Como mucho ${MAX_UNITS_PER_LINE} unidades por producto. Hay que dejar algo para los demás.`
        : `Solo quedan ${max} de «${variant.productName}» y ya las tienes todas en el carrito.`,
    );
  }

  await repo.upsertLine(id, variantId, wanted);
  return id;
}

export async function setCartQuantity(cartId: string, variantId: number, quantity: number): Promise<void> {
  if (quantity <= 0) {
    await repo.deleteLine(cartId, variantId);
    return;
  }
  const variant = await repo.findVariantForCart(variantId);
  if (!variant) {
    await repo.deleteLine(cartId, variantId);
    throw new DomainError("not_found", "Ese producto ya no está en el catálogo; lo hemos quitado del carrito.");
  }
  const max = Math.min(variant.onHand, MAX_UNITS_PER_LINE);
  await repo.upsertLine(cartId, variantId, Math.min(quantity, Math.max(max, 1)));
  if (quantity > max) {
    throw new DomainError(
      "out_of_stock",
      max === 0 ? `Se nos ha acabado «${variant.productName}».` : `Solo quedan ${max} de «${variant.productName}».`,
    );
  }
}
