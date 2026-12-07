import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { sessions } from "@/server/db/schema";
import { env } from "@/server/env";
import { DomainError } from "@/server/errors";
import { hashToken, looksLikeToken, newAccessToken } from "@/server/security/tokens";
import { verifyPassword } from "./passwords";

// Cookie propia y más corta que la de clientes: el admin no se queda "dentro" días.
export const ADMIN_COOKIE = "botin_admin";
const ADMIN_HOURS = 8;

// ADMIN_PASSWORD_HASH puede venir tal cual ($argon2id$...) o en base64 (lo que da npm run admin:hash).
export function decodeAdminHash(value: string | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("$argon2")) return value;
  const decoded = Buffer.from(value, "base64").toString("utf8");
  return decoded.startsWith("$argon2") ? decoded : null;
}

export function adminConfigured(): boolean {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH } = env();
  return Boolean(ADMIN_EMAIL && decodeAdminHash(ADMIN_PASSWORD_HASH));
}

const digest = (s: string) => createHash("sha256").update(s.trim().toLowerCase()).digest();

export async function checkAdminCredentials(email: string, password: string): Promise<void> {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH } = env();
  const stored = decodeAdminHash(ADMIN_PASSWORD_HASH);
  // la contraseña se comprueba siempre, aunque el correo no cuadre: mismo tiempo en los dos casos
  const passwordOk = await verifyPassword(stored, password);
  const emailOk = Boolean(ADMIN_EMAIL) && timingSafeEqual(digest(email), digest(ADMIN_EMAIL ?? ""));
  if (!stored || !emailOk || !passwordOk) throw new DomainError("unauthorized", "Credenciales incorrectas.");
}

export async function startAdminSession(): Promise<void> {
  const { token, hash } = newAccessToken();
  const db = await getDb();
  const now = new Date();
  await db.insert(sessions).values({ tokenHash: hash, isAdmin: true, expiresAt: new Date(now.getTime() + ADMIN_HOURS * 3_600_000) });
  await db.delete(sessions).where(and(eq(sessions.isAdmin, true), lt(sessions.expiresAt, now)));
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_HOURS * 3600,
  });
}

export async function endAdminSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token && looksLikeToken(token)) {
    const db = await getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  jar.delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  // si se quitan las variables, el panel se cierra aunque quede una sesión abierta
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token || !looksLikeToken(token)) return false;
  const db = await getDb();
  const [row] = await db
    .select({ tokenHash: sessions.tokenHash })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, hashToken(token)), eq(sessions.isAdmin, true), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return Boolean(row);
}

// Cada página y cada acción del panel empieza por aquí. Las server actions son
// endpoints públicos: que el botón solo salga en el panel no protege nada.
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/entrar");
}
