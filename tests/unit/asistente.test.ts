import { describe, expect, it, vi } from "vitest";
import { budgetFrom, searchTerms } from "@/server/assistant/guided";
import { redactForModel, restoreMarks, scrubForStorage } from "@/server/assistant/redact";
import { runTool, toolSpecs } from "@/server/assistant/tools";

vi.mock("next/cache", () => ({ io: async () => {} }));

describe("datos personales", () => {
  it("al modelo le llegan marcas en vez de correos, y vuelven al enseñar la respuesta", () => {
    const { text, secrets } = redactForModel("Soy Ana@Example.test, pedido BA-ABC234, y ana@example.test otra vez");
    expect(text).toBe("Soy [correo-1], pedido BA-ABC234, y [correo-1] otra vez");
    expect(secrets.get("[correo-1]")).toBe("ana@example.test");
    expect(restoreMarks("Mirado para [correo-1].", secrets)).toBe("Mirado para ana@example.test.");
  });

  it("teléfonos, documentos y enlaces de acceso no salen ni se guardan", () => {
    const token = "a".repeat(20) + "_-" + "B".repeat(21);
    const { text } = redactForModel(`llámame al 612 34 56 78, mi enlace /pedido/${token}`);
    expect(text).not.toMatch(/612|aaaa/);
    expect(scrubForStorage("x@y.com y [correo-2] y 600123123")).toBe("[correo] y [correo] y [número]");
  });

  it("no confunde precios ni códigos con teléfonos", () => {
    expect(redactForModel("menos de 20 € para RV-7KQ2MP").text).toBe("menos de 20 € para RV-7KQ2MP");
  });
});

describe("modo guiado", () => {
  it("saca presupuesto y palabras útiles", () => {
    expect(budgetFrom("algo por menos de 25,50 euros")).toBe(25.5);
    expect(budgetFrom("busco dados")).toBeUndefined();
    expect(searchTerms("Hola, busco dados metálicos por menos de 20 €")).toBe("dados or metálicos");
  });
});

describe("herramientas", () => {
  const ctx = { secrets: new Map(), client: "test" };

  it("rechaza herramientas inventadas y parámetros raros sin lanzar", async () => {
    expect(await runTool("borrar_pedidos", {}, ctx)).toMatchObject({ error: expect.stringContaining("No existe") });
    expect(await runTool("ver_producto", { slug: "x'; drop table orders; --" }, ctx)).toMatchObject({ error: "Parámetros no válidos." });
    expect(await runTool("buscar_productos", { texto: "dados", sql: "select 1" }, ctx)).toMatchObject({ error: "Parámetros no válidos." });
    expect(await runTool("estado_pedido", { codigo: "BA-ABC234" }, ctx)).toMatchObject({ error: "Parámetros no válidos." });
  });

  it("cada herramienta se describe al proveedor con su esquema JSON", () => {
    const specs = toolSpecs();
    expect(specs.map((s) => s.name)).toEqual([
      "buscar_productos",
      "ver_producto",
      "reservas_disponibles",
      "estado_pedido",
      "estado_reserva",
      "recomendar",
    ]);
    for (const s of specs) {
      expect(s.parameters).toMatchObject({ type: "object" });
      expect(s.parameters).not.toHaveProperty("$schema");
    }
  });
});
