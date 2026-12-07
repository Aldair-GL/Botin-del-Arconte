import { createHash, randomBytes, randomInt } from "node:crypto";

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
