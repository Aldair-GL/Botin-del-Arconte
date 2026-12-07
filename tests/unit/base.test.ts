import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveDatabaseUrl } from "@/server/db/connect";
import { slugify } from "@/lib/slug";
import { products } from "../../scripts/seed/catalog-data";

describe("slugify", () => {
  it("quita tildes, comillas y símbolos", () => {
    expect(slugify("Ōmori-03 «Tetera», escala 1/7")).toBe("omori-03-tetera-escala-1-7");
    expect(slugify("¿Quién se ha comido la carta?")).toBe("quien-se-ha-comido-la-carta");
  });

  it("no repite slugs en el catálogo de ejemplo", () => {
    const slugs = products.map((p) => slugify(p.name));
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("resolveDatabaseUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("usa PGlite en local si no hay DATABASE_URL", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(resolveDatabaseUrl(undefined)).toMatch(/^pglite:/);
  });

  it("se niega a usar la base local en producción", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_PGLITE", "");
    expect(() => resolveDatabaseUrl(undefined)).toThrow(/DATABASE_URL/);
  });

  it("respeta una URL de Postgres", () => {
    expect(resolveDatabaseUrl("postgres://u@localhost/db")).toBe("postgres://u@localhost/db");
  });
});
