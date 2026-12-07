import { describe, expect, it, vi } from "vitest";

// session.ts importa next/headers; aquí solo se prueba safeNext
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));

const { safeNext } = await import("@/server/auth/session");
const { hashPassword, verifyPassword } = await import("@/server/auth/passwords");
const { passwordSchema } = await import("@/server/validation/accounts");

describe("safeNext", () => {
  it("deja volver a rutas propias", () => {
    expect(safeNext("/cuenta/pedidos")).toBe("/cuenta/pedidos");
    expect(safeNext("/producto/dado-de-hueso?x=1")).toBe("/producto/dado-de-hueso?x=1");
  });

  it("no deja saltar a otra web", () => {
    expect(safeNext("https://malvado.example")).toBe("/cuenta");
    expect(safeNext("//malvado.example")).toBe("/cuenta");
    expect(safeNext("/\\malvado.example")).toBe("/cuenta");
    expect(safeNext("/a<script>")).toBe("/cuenta");
    expect(safeNext(undefined)).toBe("/cuenta");
  });
});

describe("contraseñas", () => {
  it("pide 10 caracteres de verdad", () => {
    expect(passwordSchema.safeParse("corta").success).toBe(false);
    expect(passwordSchema.safeParse("          a").success).toBe(false);
    expect(passwordSchema.safeParse("una frase bastante larga").success).toBe(true);
  });

  it("argon2id: verifica la buena y rechaza el resto sin lanzar", async () => {
    const stored = await hashPassword("una frase bastante larga");
    expect(stored.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(stored, "una frase bastante larga")).toBe(true);
    expect(await verifyPassword(stored, "otra cosa")).toBe(false);
    expect(await verifyPassword(null, "lo que sea")).toBe(false);
    expect(await verifyPassword("no-es-un-hash", "lo que sea")).toBe(false);
  });
});
