import { revalidateTag } from "next/cache";
import { DomainError } from "@/server/errors";
import { assertSameOriginJson, errorResponse, json, readCookie, readJson } from "@/server/http/api";
import { CART_COOKIE } from "@/server/http/cart-cookie";
import { parseCartId } from "@/server/services/cart";
import { placeOrder } from "@/server/services/orders";
import { clientKey, consume } from "@/server/services/rate-limit";
import { checkoutSchema, fieldErrors } from "@/server/validation/orders";

// POST /api/pedidos  { fullName, email, line1, ..., simulation: true } → crea el pedido con el carrito de la cookie
export async function POST(req: Request) {
  try {
    assertSameOriginJson(req);
    await consume("checkout", clientKey(req.headers));

    const parsed = checkoutSchema.safeParse(await readJson(req));
    if (!parsed.success) return json({ error: "Datos no válidos.", fields: fieldErrors(parsed.error) }, 400);

    const cartId = parseCartId(readCookie(req, CART_COOKIE));
    if (!cartId) throw new DomainError("empty_cart", "Tu carrito está vacío.");

    const order = await placeOrder(cartId, parsed.data);
    revalidateTag("catalogo", "max");
    return json({ code: order.code, totalCents: order.totalCents, trackingUrl: `/pedido/${order.token}` }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
