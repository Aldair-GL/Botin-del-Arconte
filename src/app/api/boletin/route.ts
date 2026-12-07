import { assertSameOriginJson, errorResponse, json, readJson } from "@/server/http/api";
import { getCategoryTree } from "@/server/services/catalog";
import { subscribe, SUBSCRIBE_MESSAGE } from "@/server/services/newsletter";
import { clientKey, consume } from "@/server/services/rate-limit";
import { newsletterSchema } from "@/server/validation/orders";

// POST /api/boletin  { email, interests? } → manda el correo de confirmación.
// Responde lo mismo esté o no suscrito ese correo.
export async function POST(req: Request) {
  try {
    assertSameOriginJson(req);
    await consume("newsletter", clientKey(req.headers));
    const parsed = newsletterSchema.safeParse(await readJson(req));
    if (!parsed.success) return json({ error: "Ese correo no parece válido." }, 400);

    const known = new Set((await getCategoryTree()).map((c) => c.slug));
    await subscribe(parsed.data.email, parsed.data.interests.filter((i) => known.has(i)));
    return json({ message: SUBSCRIBE_MESSAGE }, 202);
  } catch (err) {
    return errorResponse(err);
  }
}
