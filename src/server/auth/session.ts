import "server-only";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { customers, sessions } from "@/server/db/schema";
import { hashToken, looksLikeToken, newAccessToken } from "@/server/security/tokens";

export const SESSION_COOKIE = "botin_sesion";
const SESSION_DAYS = 30;

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

export type CurrentCustomer = { id: string; email: string; name: string; emailVerified: boolean };

// Abre sesión: token nuevo en la cookie y solo su hash en la base de datos.
// Se llama siempre tras comprobar la contraseña, así que cada login estrena token.
export async function startSession(customerId: string): Promise<void> {
  const { token, hash } = newAccessToken();
  const db = await getDb();
  const now = new Date();
  await db.insert(sessions).values({
    tokenHash: hash,
    customerId,
    expiresAt: new Date(now.getTime() + SESSION_DAYS * 86_400_000),
  });
  // limpieza perezosa de sesiones caducadas de esta persona
  await db.delete(sessions).where(and(eq(sessions.customerId, customerId), lt(sessions.expiresAt, now)));
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_DAYS * 86_400));
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token && looksLikeToken(token)) {
    const db = await getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export async function endAllSessions(customerId: string): Promise<void> {
  const db = await getDb();
  await db.delete(sessions).where(eq(sessions.customerId, customerId));
}

export async function getCurrentCustomer(): Promise<CurrentCustomer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !looksLikeToken(token)) return null;

  const db = await getDb();
  const [row] = await db
    .select({
      id: customers.id,
      email: customers.email,
      name: customers.name,
      emailVerifiedAt: customers.emailVerifiedAt,
    })
    .from(sessions)
    .innerJoin(customers, eq(customers.id, sessions.customerId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date()), eq(sessions.isAdmin, false)))
    .limit(1);
  if (!row) return null;
  return { id: row.id, email: row.email, name: row.name, emailVerified: row.emailVerifiedAt !== null };
}

// Solo acepta rutas internas para volver tras el login ("/cuenta", no "//otra-web.com").
export function safeNext(value: unknown, fallback = "/cuenta"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return /^[\w\-/?=&%.]*$/.test(value) ? value : fallback;
}

// Para páginas de la cuenta: sin sesión, al login (y de vuelta aquí después).
export async function requireCustomer(here: string): Promise<CurrentCustomer> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/cuenta/entrar?next=${encodeURIComponent(here)}`);
  return customer;
}
