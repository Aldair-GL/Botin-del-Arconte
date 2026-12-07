import { errorResponse, json } from "@/server/http/api";
import { unsubscribe } from "@/server/services/newsletter";
import { clientKey, consume } from "@/server/services/rate-limit";

// POST /api/boletin/baja/<enlace firmado> → baja con un clic (RFC 8058).
// La llaman los clientes de correo desde su botón de "darse de baja", sin JSON ni Origin:
// aquí no hay nada que proteger con CSRF, porque solo da de baja al dueño de la firma.
export async function POST(req: Request, ctx: RouteContext<"/api/boletin/baja/[token]">) {
  try {
    await consume("newsletterLink", clientKey(req.headers));
    const { token } = await ctx.params;
    await unsubscribe(token);
    return json({ status: "unsubscribed" });
  } catch (err) {
    return errorResponse(err);
  }
}
