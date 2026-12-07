import "server-only";
import { DomainError } from "@/server/errors";
import * as repo from "@/server/repositories/assistant";
import { consume } from "@/server/services/rate-limit";
import { GUIDED_SUGGESTIONS, guidedReply } from "./guided";
import { SYSTEM_PROMPT } from "./prompt";
import { getProvider } from "./providers";
import { redactForModel, restoreMarks, scrubForStorage } from "./redact";
import { runTool, toolSpecs, type ToolContext } from "./tools";

export const MAX_MESSAGE = 500;
const MAX_ROUNDS = 3;

export type AssistantMode = "ai" | "guided";
export type AssistantAnswer = { conversationId: string; reply: string; mode: AssistantMode };

export function assistantMode(): AssistantMode {
  return getProvider() ? "ai" : "guided";
}

export { GUIDED_SUGGESTIONS };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const scrubJson = (value: unknown): unknown => JSON.parse(scrubForStorage(JSON.stringify(value ?? {})));

export async function ask(input: { conversationId?: string | null; message: string; client: string }): Promise<AssistantAnswer> {
  const message = input.message.replace(/\s+/g, " ").trim();
  if (!message) throw new DomainError("invalid", "Escribe algo primero.");
  if (message.length > MAX_MESSAGE) throw new DomainError("invalid", `Como mucho ${MAX_MESSAGE} caracteres por mensaje.`);
  await consume("assistant", input.client);

  const provider = getProvider();
  let mode: AssistantMode = provider ? "ai" : "guided";
  const conversationId = await repo.findOrCreateConversation(
    input.conversationId && UUID.test(input.conversationId) ? input.conversationId : null,
    input.client,
    mode,
  );

  const { text: redacted, secrets } = redactForModel(message);
  const ctx: ToolContext = { secrets, client: input.client };
  const calls: repo.StoredMessage[] = [];
  const run = async (name: string, args: unknown) => {
    const result = await runTool(name, args, ctx);
    calls.push({ role: "tool", content: result.error ? `error: ${String(result.error)}` : "ok", toolName: String(name).slice(0, 40), toolInput: scrubJson(args) });
    return result;
  };

  let reply = "";
  if (provider) {
    try {
      const history = (await repo.recentTurns(conversationId)).map((t) => ({ role: t.role, text: t.content }));
      reply = await provider.reply({
        system: SYSTEM_PROMPT,
        history: [...history, { role: "user", text: redacted }],
        tools: toolSpecs(),
        runTool: run,
        maxRounds: MAX_ROUNDS,
      });
    } catch (err) {
      // sin cuota, caído o lento: se contesta en modo guiado en vez de dejar a la persona colgada
      console.warn("Asistente IA no disponible:", err instanceof Error ? err.message : err);
    }
    if (!reply) {
      mode = "guided";
      reply = `El asistente con IA no responde ahora mismo, así que te contesto en modo sencillo.\n\n${await guidedReply(message, run)}`;
    }
  } else {
    reply = await guidedReply(message, run);
  }

  reply = reply.slice(0, 2_000);
  await repo.appendMessages(
    conversationId,
    [{ role: "user", content: scrubForStorage(message) }, ...calls, { role: "assistant", content: scrubForStorage(reply) }],
    mode,
  );
  return { conversationId, reply: restoreMarks(reply, secrets), mode };
}
