import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import { assistantConversations, assistantMessages } from "@/server/db/schema";

type Mode = "ai" | "guided";

// Solo continúa una conversación si es del mismo cliente (hash de IP); si no, empieza otra.
export async function findOrCreateConversation(id: string | null, clientHash: string, mode: Mode): Promise<string> {
  const db = await getDb();
  if (id) {
    const [row] = await db
      .select({ id: assistantConversations.id })
      .from(assistantConversations)
      .where(and(eq(assistantConversations.id, id), eq(assistantConversations.clientHash, clientHash)));
    if (row) return row.id;
  }
  const [created] = await db.insert(assistantConversations).values({ clientHash, mode }).returning({ id: assistantConversations.id });
  return created.id;
}

export async function recentTurns(conversationId: string, limit = 10) {
  const db = await getDb();
  const rows = await db
    .select({ role: assistantMessages.role, content: assistantMessages.content })
    .from(assistantMessages)
    .where(and(eq(assistantMessages.conversationId, conversationId), inArray(assistantMessages.role, ["user", "assistant"])))
    .orderBy(desc(assistantMessages.createdAt), desc(assistantMessages.id))
    .limit(limit);
  return rows.reverse() as { role: "user" | "assistant"; content: string }[];
}

export type StoredMessage = { role: "user" | "assistant" | "tool"; content: string; toolName?: string; toolInput?: unknown };

export async function appendMessages(conversationId: string, messages: StoredMessage[], mode: Mode) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.insert(assistantMessages).values(
      messages.map((m) => ({
        conversationId,
        role: m.role,
        content: m.content,
        toolName: m.toolName ?? null,
        toolInput: m.toolInput ?? null,
      })),
    );
    await tx.update(assistantConversations).set({ lastMessageAt: new Date(), mode }).where(eq(assistantConversations.id, conversationId));
  });
}
