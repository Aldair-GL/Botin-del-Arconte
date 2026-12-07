import { describe, expect, it } from "vitest";
import { formatPrice, formatShortDate } from "@/lib/format";
import { renderIllustration } from "@/server/art/illustration";
import { availabilityOf } from "@/server/services/availability";
import { catalogQueryToSearchParams, parseCatalogQuery } from "@/server/validation/catalog";

describe("parseCatalogQuery", () => {
  it("acepta filtros repetidos y los deja como listas", () => {
    const q = parseCatalogQuery({ rareza: ["rara", "epica"], universo: "los-nueve-faros" });
    expect(q.rareza).toEqual(["rara", "epica"]);
    expect(q.universo).toEqual(["los-nueve-faros"]);
    expect(q.pagina).toBe(1);
  });

  it("ignora lo que no entiende en vez de fallar", () => {
    const q = parseCatalogQuery({
      rareza: ["rara", "legendaria"],
      universo: "<script>",
      disp: "mañana",
      orden: "aleatorio",
      pagina: "-3",
    });
    expect(q.rareza).toEqual(["rara"]);
    expect(q.universo).toEqual([]);
    expect(q.disp).toBeUndefined();
    expect(q.orden).toBeUndefined();
    expect(q.pagina).toBe(1);
  });

  it("no convierte un precio vacío en 0", () => {
    const q = parseCatalogQuery({ min: "", max: "" });
    expect(q.min).toBeUndefined();
    expect(q.max).toBeUndefined();
    expect(parseCatalogQuery({ max: "25.5" }).max).toBe(25.5);
  });

  it("recorta la búsqueda y descarta las vacías", () => {
    expect(parseCatalogQuery({ q: "   " }).q).toBeUndefined();
    expect(parseCatalogQuery({ q: "  dados " }).q).toBe("dados");
    expect(parseCatalogQuery({ q: "x".repeat(200) }).q).toBeUndefined();
  });

  it("ida y vuelta por la URL sin perder nada", () => {
    const original = parseCatalogQuery({ q: "faro", rareza: ["epica"], min: "10", pagina: "2" });
    const params = catalogQueryToSearchParams(original);
    // como lo entrega Next: texto si el parámetro sale una vez, lista si se repite
    const raw = Object.fromEntries(
      [...new Set(params.keys())].map((k) => {
        const all = params.getAll(k);
        return [k, all.length === 1 ? all[0] : all];
      }),
    );
    const back = parseCatalogQuery(raw);
    expect(back).toEqual(original);
  });
});

describe("availabilityOf", () => {
  it("distingue stock, últimas unidades, reserva y agotado", () => {
    expect(availabilityOf(10, 0, null)).toEqual({ kind: "in_stock", units: 10 });
    expect(availabilityOf(2, 5, "2026-12-20")).toEqual({ kind: "low_stock", units: 2 });
    expect(availabilityOf(0, 5, "2026-12-20")).toEqual({ kind: "reservable", units: 5, arrives: "2026-12-20" });
    expect(availabilityOf(0, 0, null)).toEqual({ kind: "sold_out" });
  });
});

describe("formato", () => {
  it("precios en euros a la española", () => {
    // Intl mete un espacio duro antes del €
    expect(formatPrice(450).replace(/\s/g, " ")).toBe("4,50 €");
    expect(formatPrice(12900).replace(/\s/g, " ")).toBe("129,00 €");
  });

  it("fechas cortas sin desfase de zona horaria", () => {
    expect(formatShortDate("2026-12-19")).toBe("19 dic");
  });
});

describe("renderIllustration", () => {
  const base = {
    name: "Taza «Llamada de socorro (es café)»",
    topCategorySlug: "merch-anime",
    categorySlug: "hogar",
    rarity: "common" as const,
    accent: "#2b6b6b",
  };

  it("dibuja siempre lo mismo para el mismo producto", () => {
    expect(renderIllustration({ ...base, view: 1 })).toBe(renderIllustration({ ...base, view: 1 }));
    expect(renderIllustration({ ...base, view: 1 })).not.toBe(renderIllustration({ ...base, view: 2 }));
  });

  it("es un SVG sin nada ejecutable", () => {
    const svg = renderIllustration({ ...base, view: 1 });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).not.toMatch(/<script|on\w+=|href=/i);
  });
});
