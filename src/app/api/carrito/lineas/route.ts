import { DomainError } from "@/server/errors";
import { assertSameOriginJson, errorResponse, json, readCookie, readJson, setCookieHeader } from "@/server/http/api";
import { CART_COOKIE, cartCookieOptions } from "@/server/http/cart-cookie";
import { addToCart, getCart, parseCartId } from "@/server/services/cart";
import { clientKey, consume } from "@/server/services/rate-limit";
import { cartLineSchema } from "@/server/validation/orders";

// POST /api/carrito/lineas  { variantId, quantity } → añade unidades
export async function POST(req: Request) {
  try {
    assertSameOriginJson(req);
    await consume("cart", clientKey(req.headers));
    const parsed = cartLineSchema.safeParse(await readJson(req));
    if (!parsed.success || parsed.data.quantity < 1) throw new DomainError("invalid", "variantId y quantity (1-20) son obligatorios.");

    const cartId = await addToCart(parseCartId(readCookie(req, CART_COOKIE)), parsed.data.variantId, parsed.data.quantity);
    return json(await getCart(cartId), 200, {
      "Set-Cookie": setCookieHeader(CART_COOKIE, cartId, cartCookieOptions),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
