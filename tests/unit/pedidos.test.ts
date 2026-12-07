import { describe, expect, it } from "vitest";
import { canTransition, customerCanCancel, nextStatuses } from "@/server/services/order-status";
import { computeTotals, FREE_SHIPPING_FROM_CENTS, SHIPPING_CENTS } from "@/server/services/pricing";
import { allocateStock } from "@/server/services/stock-allocation";
import { hashToken, looksLikeToken, newAccessToken, newPublicCode, normalizeCode } from "@/server/security/tokens";

describe("computeTotals", () => {
  it("cobra envío por debajo del mínimo y dice cuánto falta", () => {
    const t = computeTotals([{ unitPriceCents: 1250, quantity: 2 }]);
    expect(t).toEqual({
      subtotalCents: 2500,
      shippingCents: SHIPPING_CENTS,
      totalCents: 2500 + SHIPPING_CENTS,
      missingForFreeShippingCents: FREE_SHIPPING_FROM_CENTS - 2500,
    });
  });

  it("el envío es gratis justo en el mínimo", () => {
    const t = computeTotals([{ unitPriceCents: FREE_SHIPPING_FROM_CENTS, quantity: 1 }]);
    expect(t.shippingCents).toBe(0);
    expect(t.missingForFreeShippingCents).toBe(0);
  });

  it("un carrito vacío no cobra envío", () => {
    expect(computeTotals([]).totalCents).toBe(0);
  });

  it("rechaza precios con decimales y cantidades raras", () => {
    expect(() => computeTotals([{ unitPriceCents: 10.5, quantity: 1 }])).toThrow();
    expect(() => computeTotals([{ unitPriceCents: 100, quantity: 0 }])).toThrow();
    expect(() => computeTotals([{ unitPriceCents: 100, quantity: -2 }])).toThrow();
  });
});

describe("allocateStock", () => {
  const slots = [
    { locationId: 3, kind: "warehouse" as const, quantity: 10 },
    { locationId: 1, kind: "store" as const, quantity: 1 },
    { locationId: 2, kind: "store" as const, quantity: 2 },
  ];

  it("vacía antes las tiendas, empezando por la que más tiene", () => {
    expect(allocateStock(slots, 4)).toEqual([
      { locationId: 2, take: 2 },
      { locationId: 1, take: 1 },
      { locationId: 3, take: 1 },
    ]);
  });

  it("devuelve null si no llega", () => {
    expect(allocateStock(slots, 14)).toBeNull();
  });

  it("ignora huecos con cantidad 0 o negativa", () => {
    expect(allocateStock([{ locationId: 9, kind: "store", quantity: -1 }, ...slots], 1)).toEqual([
      { locationId: 2, take: 1 },
    ]);
  });
});

describe("estados del pedido", () => {
  it("solo se cancela antes de enviar", () => {
    expect(customerCanCancel("pending")).toBe(true);
    expect(customerCanCancel("preparing")).toBe(true);
    expect(customerCanCancel("shipped")).toBe(false);
    expect(customerCanCancel("cancelled")).toBe(false);
  });

  it("no se puede saltar ni volver atrás", () => {
    expect(canTransition("pending", "delivered")).toBe(false);
    expect(canTransition("shipped", "preparing")).toBe(false);
    expect(nextStatuses("delivered")).toEqual([]);
  });
});

describe("tokens y códigos", () => {
  it("el token tiene el formato esperado y solo se guarda su hash", () => {
    const { token, hash } = newAccessToken();
    expect(looksLikeToken(token)).toBe(true);
    expect(hash).toBe(hashToken(token));
    expect(hash).not.toContain(token);
  });

  it("looksLikeToken descarta basura antes de ir a la base de datos", () => {
    expect(looksLikeToken("abc")).toBe(false);
    expect(looksLikeToken("../".repeat(15))).toBe(false);
  });

  it("los códigos públicos no usan caracteres ambiguos", () => {
    for (let i = 0; i < 200; i++) expect(newPublicCode("BA")).toMatch(/^BA-[2-9A-HJKMNP-Z]{6}$/);
    expect(normalizeCode(" ba-x5u6ur ")).toBe("BA-X5U6UR");
  });
});
