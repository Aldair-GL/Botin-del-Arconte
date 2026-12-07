import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// Enlaces de seguimiento: el token va en la URL y en la base de datos solo su hash.
// Si alguien se lleva una copia de la base de datos, no puede abrir ningún pedido.

export function newAccessToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function looksLikeToken(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

// Sin 0/O ni 1/I/L: los códigos se dictan por teléfono y se copian a mano.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function newPublicCode(prefix: string, length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${code}`;
}

export function normalizeCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

// Enlaces firmados que hay que poder volver a generar (la baja del boletín va en cada correo).
// Formato "<id>.<firma>"; la firma es un HMAC con TOKEN_SECRET, así que no se puede inventar.
export function signId(purpose: string, id: number, secret: string): string {
  const sig = createHmac("sha256", secret).update(`${purpose}:${id}`).digest("base64url").slice(0, 32);
  return `${id}.${sig}`;
}

export function verifySignedId(purpose: string, value: string, secret: string): number | null {
  const match = /^(\d{1,10})\.([A-Za-z0-9_-]{32})$/.exec(value);
  if (!match) return null;
  const id = Number(match[1]);
  const expected = Buffer.from(signId(purpose, id, secret));
  const given = Buffer.from(value);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}
