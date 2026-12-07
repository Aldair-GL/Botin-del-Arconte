import { describe, expect, it, vi } from "vitest";
import { parseEurosToCents } from "@/lib/format";
import { decodeAdminHash } from "@/server/auth/admin";
import { hashPassword } from "@/server/auth/passwords";
import { adminReservationTargets } from "@/server/services/admin";
import { splitArrival } from "@/server/services/reservation-rules";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

describe("splitArrival", () => {
  const cola = [
    { id: 1, quantity: 2 },
    { id: 2, quantity: 3 },
    { id: 3, quantity: 1 },
  ];

  it("cubre reservas enteras por orden y el resto va a la venta", () => {
    expect(splitArrival(cola, 10)).toEqual({ readyIds: [1, 2, 3], held: 6, sellable: 4 });
  });

  it("no se salta a nadie aunque una reserva posterior cupiera", () => {
    // con 4 unidades: la 1 (2) entra, la 2 (3) no cabe y la 3 (1) espera su turno
    expect(splitArrival(cola, 4)).toEqual({ readyIds: [1], held: 2, sellable: 2 });
  });

  it("sin reservas todo es vendible", () => {
    expect(splitArrival([], 5)).toEqual({ readyIds: [], held: 0, sellable: 5 });
  });
});

describe("parseEurosToCents", () => {
  it.each([
    ["12", 1200],
    ["12,5", 1250],
    ["12.50", 1250],
    [" 0,99 ", 99],
  ])("%s → %i", (input, cents) => {
    expect(parseEurosToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "-3", "1,234", "1e3"])("rechaza «%s»", (input) => {
    expect(parseEurosToCents(input)).toBeNull();
  });
});

describe("decodeAdminHash", () => {
  it("acepta el hash tal cual o en base64", async () => {
    const hash = await hashPassword("una contraseña de prueba");
    expect(decodeAdminHash(hash)).toBe(hash);
    expect(decodeAdminHash(Buffer.from(hash).toString("base64"))).toBe(hash);
  });

  it("ignora lo que no es un hash argon2", () => {
    expect(decodeAdminHash(undefined)).toBeNull();
    expect(decodeAdminHash("")).toBeNull();
    expect(decodeAdminHash(Buffer.from("hola").toString("base64"))).toBeNull();
  });
});

describe("adminReservationTargets", () => {
  it("desde el panel nunca se marca «lista» a mano", () => {
    expect(adminReservationTargets("active")).not.toContain("ready");
    expect(adminReservationTargets("active")).toEqual(expect.arrayContaining(["cancelled", "expired"]));
    expect(adminReservationTargets("ready")).toContain("completed");
  });

  it("una reserva cerrada ya no se toca", () => {
    expect(adminReservationTargets("completed")).toEqual([]);
    expect(adminReservationTargets("cancelled")).toEqual([]);
  });
});
