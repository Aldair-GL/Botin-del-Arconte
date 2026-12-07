import { revalidateTag } from "next/cache";
import { DomainError } from "@/server/errors";
import { assertSameOrigin, errorResponse, json } from "@/server/http/api";
import { clientKey, consume } from "@/server/services/rate-limit";
import { cancelReservationByToken, getReservationByToken } from "@/server/services/reservations";

// GET /api/reservas/<token> → estado de la reserva
export async function GET(_req: Request, ctx: RouteContext<"/api/reservas/[token]">) {
  try {
    const { token } = await ctx.params;
    const reservation = await getReservationByToken(token);
    if (!reservation) throw new DomainError("not_found", "No encontramos esa reserva.");
    return json(reservation);
  } catch (err) {
    return errorResponse(err);
  }
}

// DELETE /api/reservas/<token> → cancelar
export async function DELETE(req: Request, ctx: RouteContext<"/api/reservas/[token]">) {
  try {
    assertSameOrigin(req);
    await consume("reservationCancel", clientKey(req.headers));
    const { token } = await ctx.params;
    const result = await cancelReservationByToken(token);
    revalidateTag("catalogo", "max");
    return json({ code: result.code, status: "cancelled" });
  } catch (err) {
    return errorResponse(err);
  }
}
