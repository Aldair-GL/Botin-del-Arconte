"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { publicMessage } from "@/server/errors";
import { CART_COOKIE, cartCookieOptions } from "@/server/http/cart-cookie";
import { addToCart, parseCartId, setCartQuantity } from "@/server/services/cart";
import { clientKey, consume } from "@/server/services/rate-limit";
import { cartLineSchema } from "@/server/validation/orders";

export type CartActionState = { ok: boolean; message: string; at: number } | null;

export async function addToCartAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = cartLineSchema.safeParse({ variantId: formData.get("variantId"), quantity: formData.get("quantity") ?? 1 });
  if (!parsed.success || parsed.data.quantity < 1) return { ok: false, message: "No hemos entendido qué querías añadir.", at: Date.now() };

  try {
    await consume("cart", clientKey(await headers()));
    const jar = await cookies();
    const cartId = await addToCart(parseCartId(jar.get(CART_COOKIE)?.value), parsed.data.variantId, parsed.data.quantity);
    jar.set(CART_COOKIE, cartId, cartCookieOptions);
    refresh();
    return { ok: true, message: "Añadido al carrito.", at: Date.now() };
  } catch (err) {
    refresh();
    return { ok: false, message: publicMessage(err), at: Date.now() };
  }
}

export async function updateCartLineAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = cartLineSchema.safeParse({ variantId: formData.get("variantId"), quantity: formData.get("quantity") });
  if (!parsed.success) return { ok: false, message: "Cantidad no válida.", at: Date.now() };

  const cartId = parseCartId((await cookies()).get(CART_COOKIE)?.value);
  if (!cartId) return { ok: false, message: "Tu carrito ha caducado.", at: Date.now() };

  try {
    await consume("cart", clientKey(await headers()));
    await setCartQuantity(cartId, parsed.data.variantId, parsed.data.quantity);
    return { ok: true, message: parsed.data.quantity === 0 ? "Quitado del carrito." : "Cantidad actualizada.", at: Date.now() };
  } catch (err) {
    return { ok: false, message: publicMessage(err), at: Date.now() };
  } finally {
    // el carrito no se cachea; refresh() repinta la página y el contador de la cabecera
    refresh();
  }
}
