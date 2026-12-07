import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { rateLimits } from "@/server/db/schema";
import { env } from "@/server/env";
import { DomainError } from "@/server/errors";

// Límite de peticiones en Postgres, por ventanas fijas. No es lo más fino del mundo,
// pero no necesita Redis ni ningún servicio de pago.

export const LIMITS = {
  checkout: { limit: 5, windowSeconds: 600 },
  cart: { limit: 60, windowSeconds: 60 },
  orderLookup: { limit: 10, windowSeconds: 600 },
  orderCancel: { limit: 10, windowSeconds: 600 },
  reservation: { limit: 5, windowSeconds: 600 },
  reservationCancel: { limit: 10, windowSeconds: 600 },
  newsletter: { limit: 5, windowSeconds: 600 },
  newsletterLink: { limit: 20, windowSeconds: 600 },
  login: { limit: 10, windowSeconds: 600 },
  loginEmail: { limit: 5, windowSeconds: 600 },
  register: { limit: 5, windowSeconds: 600 },
  passwordReset: { limit: 5, windowSeconds: 600 },
  account: { limit: 60, windowSeconds: 600 },
  adminLogin: { limit: 5, windowSeconds: 900 },
  assistant: { limit: 20, windowSeconds: 600 },
} as const;

const DEV_SALT = "solo-para-desarrollo-cambiame";

// La IP nunca se guarda tal cual: se mezcla con una sal y se guarda el hash.
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || headers.get("x-real-ip") || "local";
  const salt = env().RATE_LIMIT_SALT ?? DEV_SALT;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export async function consume(action: keyof typeof LIMITS, client: string): Promise<void> {
  const { limit, windowSeconds } = LIMITS[action];
  const windowStart = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const db = await getDb();

  const [row] = await db
    .insert(rateLimits)
    .values({ key: `${action}:${client}`, windowStart, hits: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { hits: sql`${rateLimits.hits} + 1` },
    })
    .returning({ hits: rateLimits.hits });

  if (row.hits > limit) {
    throw new DomainError("rate_limited", "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.");
  }

  // limpieza perezosa: de vez en cuando se borran ventanas viejas
  if (Math.random() < 0.02) {
    await db.execute(sql`delete from ${rateLimits} where ${rateLimits.windowStart} < now() - interval '1 day'`);
  }
}
