import { revalidateTag } from "next/cache";
import { DomainError } from "@/server/errors";
import { assertSameOrigin, errorResponse, json } from "@/server/http/api";
import { cancelOrderByToken, getOrderByToken } from "@/server/services/orders";
import { clientKey, consume } from "@/server/services/rate-limit";

// GET /api/pedidos/<token> → estado del pedido
export async function GET(_req: Request, ctx: RouteContext<"/api/pedidos/[token]">) {
  try {
    const { token } = await ctx.params;
    const order = await getOrderByToken(token);
    if (!order) throw new DomainError("not_found", "No encontramos ese pedido.");
    return json(order);
  } catch (err) {
    return errorResponse(err);
  }
}

// DELETE /api/pedidos/<token> → cancelar (solo si no ha salido)
export async function DELETE(req: Request, ctx: RouteContext<"/api/pedidos/[token]">) {
  try {
    // DELETE desde otra web necesita preflight de CORS, que no damos; aun así se comprueba el origen
    assertSameOrigin(req);
    await consume("orderCancel", clientKey(req.headers));
    const { token } = await ctx.params;
    const result = await cancelOrderByToken(token);
    revalidateTag("catalogo", "max");
    return json({ code: result.code, status: "cancelled" });
  } catch (err) {
    return errorResponse(err);
  }
}
