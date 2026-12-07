import { revalidateTag } from "next/cache";
import { assertSameOriginJson, errorResponse, json, readJson } from "@/server/http/api";
import { clientKey, consume } from "@/server/services/rate-limit";
import { placeReservation } from "@/server/services/reservations";
import { fieldErrors, reservationSchema } from "@/server/validation/orders";

// POST /api/reservas  { variantId, quantity, fullName, email } → aparta unidades de lo que viene de camino
export async function POST(req: Request) {
  try {
    assertSameOriginJson(req);
    await consume("reservation", clientKey(req.headers));

    const parsed = reservationSchema.safeParse(await readJson(req));
    if (!parsed.success) return json({ error: "Datos no válidos.", fields: fieldErrors(parsed.error) }, 400);

    const r = await placeReservation(parsed.data);
    revalidateTag("catalogo", "max");
    return json({ code: r.code, expectedOn: r.expectedOn, trackingUrl: `/reserva/${r.token}` }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
