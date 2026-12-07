import { z } from "zod";
import { ask, MAX_MESSAGE } from "@/server/assistant/service";
import { assertSameOriginJson, errorResponse, json, readJson } from "@/server/http/api";
import { clientKey } from "@/server/services/rate-limit";

const bodySchema = z.object({
  conversationId: z.string().max(40).nullish(),
  message: z.string().max(MAX_MESSAGE * 2),
});

// POST /api/asistente  { conversationId?, message } → { conversationId, reply, mode }
export async function POST(req: Request) {
  try {
    assertSameOriginJson(req);
    const parsed = bodySchema.safeParse(await readJson(req, 4_000));
    if (!parsed.success) return json({ error: "Mensaje no válido." }, 400);
    const answer = await ask({ ...parsed.data, client: clientKey(req.headers) });
    return json(answer);
  } catch (err) {
    return errorResponse(err);
  }
}
