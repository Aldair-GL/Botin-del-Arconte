import { describe, expect, it } from "vitest";
import { productJsonLd, serializeJsonLd } from "@/lib/json-ld";

const product = {
  slug: "dado-de-prueba",
  name: "Dado de prueba",
  summary: "Rueda bien.",
  categoryName: "Dados",
  universeName: null,
  images: [{ src: "/arte/dado-de-prueba/1.svg" }],
  variants: [
    { sku: "D-1", label: "Rojo", priceCents: 1250, availability: { kind: "in_stock" as const, units: 9 } },
    { sku: "D-2", label: "Azul", priceCents: 1300, availability: { kind: "reservable" as const, units: 2, arrives: null } },
  ],
  rating: null,
};

describe("JSON-LD de producto", () => {
  it("una oferta por variante, con precio en euros y URLs absolutas", () => {
    const ld = productJsonLd(product, "https://botin.example");
    expect(ld.url).toBe("https://botin.example/producto/dado-de-prueba");
    expect(ld.image).toEqual(["https://botin.example/arte/dado-de-prueba/1.svg"]);
    expect(ld.offers).toMatchObject([
      { sku: "D-1", price: "12.50", priceCurrency: "EUR", availability: "https://schema.org/InStock" },
      { sku: "D-2", price: "13.00", availability: "https://schema.org/PreOrder" },
    ]);
    expect(ld).not.toHaveProperty("brand");
    expect(ld).not.toHaveProperty("aggregateRating");
  });

  it("no deja cerrar la etiqueta script desde un texto", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});
