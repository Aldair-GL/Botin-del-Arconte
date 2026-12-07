import { eq, isNull } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/server/db";
import { products } from "@/server/db/schema/catalog";
import { findRelatedProducts, findSitemapProducts } from "@/server/repositories/catalog";
import { migrateDb } from "../../scripts/lib/migrate-db";
import { seedDb } from "../../scripts/lib/seed-db";

vi.mock("next/cache", () => ({ io: async () => {}, cacheLife: () => {}, cacheTag: () => {} }));

process.env.DATABASE_URL = "pglite:memory";

beforeAll(async () => {
  const db = await getDb();
  await migrateDb(db, "pglite");
  await seedDb(db);
}, 60_000);

describe("catálogo", () => {
  it("relacionados de un producto sin universo (antes rompía el ORDER BY)", async () => {
    const db = await getDb();
    const [p] = await db
      .select({ id: products.id, categoryId: products.categoryId })
      .from(products)
      .where(isNull(products.universeId))
      .limit(1);
    expect(p).toBeDefined();
    const related = await findRelatedProducts(p.id, null, p.categoryId);
    expect(related.every((r) => r.id !== p.id)).toBe(true);
  });

  it("el sitemap solo lleva productos a la venta", async () => {
    const db = await getDb();
    const [one] = await db.select({ id: products.id, slug: products.slug }).from(products).limit(1);
    await db.update(products).set({ status: "draft" }).where(eq(products.id, one.id));
    const slugs = (await findSitemapProducts()).map((r) => r.slug);
    expect(slugs).not.toContain(one.slug);
    expect(slugs.length).toBeGreaterThan(40);
  });
});
