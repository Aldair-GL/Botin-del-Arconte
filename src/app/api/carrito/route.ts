import { errorResponse, json, readCookie } from "@/server/http/api";
import { CART_COOKIE } from "@/server/http/cart-cookie";
import { getCart, parseCartId } from "@/server/services/cart";

// GET /api/carrito → el carrito de la cookie
export async function GET(req: Request) {
  try {
    const cart = await getCart(parseCartId(readCookie(req, CART_COOKIE)));
    return json(cart);
  } catch (err) {
    return errorResponse(err);
  }
}
