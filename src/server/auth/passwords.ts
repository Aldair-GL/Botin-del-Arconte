import "server-only";
import { hash, verify } from "@node-rs/argon2";

// Argon2id con los parámetros mínimos que recomienda OWASP (19 MiB, 2 pasadas, 1 hilo).
// Así cabe holgado en una función de Vercel del plan gratuito.
const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

// Un hash de verdad para comparar cuando el correo no existe: así tardan lo mismo
// "no hay cuenta" y "contraseña incorrecta", y el tiempo no delata quién está registrado.
let dummy: Promise<string> | undefined;

export async function verifyPassword(stored: string | null, password: string): Promise<boolean> {
  dummy ??= hashPassword("contraseña-de-relleno-para-igualar-tiempos");
  try {
    return await verify(stored ?? (await dummy), password);
  } catch {
    return false;
  }
}
