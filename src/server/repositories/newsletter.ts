import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { newsletterSubscribers as subs } from "@/server/db/schema";

const byEmail = (email: string) => sql`lower(${subs.email}) = ${email.toLowerCase()}`;

export async function findSubscriber(email: string) {
  const db = await getDb();
  const [row] = await db
    .select({ id: subs.id, status: subs.status, confirmSentAt: subs.confirmSentAt })
    .from(subs)
    .where(byEmail(email))
    .limit(1);
  return row ?? null;
}

// Alta o vuelta a "pendiente" con un enlace nuevo, en una sola sentencia.
// En SQL a mano porque el índice único es sobre lower(email) y Drizzle no acepta expresiones como objetivo.
export async function upsertPending(email: string, interests: string[], tokenHash: string, now: Date) {
  const db = await getDb();
  const list = interests.length
    ? sql`array[${sql.join(
        interests.map((i) => sql`${i}`),
        sql`, `,
      )}]::text[]`
    : sql`'{}'::text[]`;
  await db.execute(sql`
    insert into newsletter_subscribers (email, interests, status, confirm_token_hash, confirm_sent_at)
    values (${email}, ${list}, 'pending', ${tokenHash}, ${now.toISOString()})
    on conflict (lower(email)) do update set
      interests = excluded.interests,
      status = 'pending',
      confirm_token_hash = excluded.confirm_token_hash,
      confirm_sent_at = excluded.confirm_sent_at,
      unsubscribed_at = null
    -- si mientras tanto alguien lo confirmó, no se toca
    where newsletter_subscribers.status <> 'confirmed'
  `);
}

export async function findPendingByTokenHash(tokenHash: string) {
  const db = await getDb();
  const [row] = await db
    .select({ id: subs.id, email: subs.email, confirmSentAt: subs.confirmSentAt })
    .from(subs)
    .where(and(eq(subs.confirmTokenHash, tokenHash), eq(subs.status, "pending")))
    .limit(1);
  return row ?? null;
}

export async function markConfirmed(id: number, tokenHash: string, now: Date) {
  const db = await getDb();
  // el enlace es de un solo uso: se borra el hash al confirmar
  const [row] = await db
    .update(subs)
    .set({ status: "confirmed", confirmedAt: now, confirmTokenHash: null })
    .where(and(eq(subs.id, id), eq(subs.confirmTokenHash, tokenHash), eq(subs.status, "pending")))
    .returning({ id: subs.id, email: subs.email });
  return row ?? null;
}

export async function findSubscriberById(id: number) {
  const db = await getDb();
  const [row] = await db
    .select({ id: subs.id, email: subs.email, status: subs.status })
    .from(subs)
    .where(eq(subs.id, id))
    .limit(1);
  return row ?? null;
}

export async function markUnsubscribed(id: number, now: Date) {
  const db = await getDb();
  await db
    .update(subs)
    .set({ status: "unsubscribed", unsubscribedAt: now, confirmTokenHash: null })
    .where(eq(subs.id, id));
}
