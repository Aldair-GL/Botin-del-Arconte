// Rellena la base de datos con el catálogo de ejemplo. Borra antes todo lo que haya.
import { sql } from "drizzle-orm";
import type { Db } from "../../src/server/db/connect";
import * as s from "../../src/server/db/schema";
import { slugify } from "../../src/lib/slug";
import * as data from "../seed/catalog-data";
import { newAccessToken, newPublicCode } from "../../src/server/security/tokens";

// gente inventada para las reservas de ejemplo (dominio reservado .test)
const FAKE_PEOPLE = [
  ["Marta Ejemplo", "marta@example.test"],
  ["Iker Pruebas", "iker@example.test"],
  ["Lucía Demo", "lucia@example.test"],
] as const;

// PRNG con semilla: así el stock sale igual en cada seed y las capturas no cambian.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261207);
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const cents = (euros: number) => Math.round(euros * 100);

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function skuFor(productIndex: number, variantIndex: number, category: string) {
  const prefix = category.replace(/-/g, "").slice(0, 3).toUpperCase();
  return `${prefix}-${String(productIndex + 1).padStart(3, "0")}-${variantIndex + 1}`;
}
export async function seedDb(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    // vaciar en un solo TRUNCATE para que las FK no se quejen
    await tx.execute(sql`
      truncate table
        assistant_messages, assistant_conversations, rate_limits, outbound_emails, newsletter_subscribers,
        reservation_events, reservations, order_events, order_items, orders, cart_items, carts,
        reviews, wishlist_items, wishlists, addresses, sessions, customers,
        incoming_shipments, stock_levels, locations, suppliers,
        product_tags, tags, product_images, product_variants, products, universes, categories
      restart identity cascade
    `);

    const universeIds = new Map<string, number>();
    for (const u of data.universes) {
      const [row] = await tx.insert(s.universes).values(u).returning({ id: s.universes.id });
      universeIds.set(u.slug, row.id);
    }

    const categoryIds = new Map<string, number>();
    for (const [i, c] of data.categories.entries()) {
      const [parent] = await tx
        .insert(s.categories)
        .values({ slug: c.slug, name: c.name, blurb: c.blurb, position: i })
        .returning({ id: s.categories.id });
      categoryIds.set(c.slug, parent.id);
      for (const [j, [slug, name]] of c.children.entries()) {
        const [child] = await tx
          .insert(s.categories)
          .values({ slug, name, parentId: parent.id, position: j })
          .returning({ id: s.categories.id });
        categoryIds.set(slug, child.id);
      }
    }

    const tagIds = new Map<string, number>();
    for (const [slug, name] of data.tags) {
      const [row] = await tx.insert(s.tags).values({ slug, name }).returning({ id: s.tags.id });
      tagIds.set(slug, row.id);
    }

    const supplierIds = new Map<string, number>();
    for (const sup of data.suppliers) {
      const [row] = await tx.insert(s.suppliers).values(sup).returning({ id: s.suppliers.id });
      supplierIds.set(sup.name, row.id);
    }

    const locationIds = new Map<string, number>();
    for (const loc of data.locations) {
      const [row] = await tx
        .insert(s.locations)
        .values({
          code: loc.code,
          name: loc.name,
          kind: loc.kind,
          supplierId: loc.supplier ? supplierIds.get(loc.supplier)! : null,
        })
        .returning({ id: s.locations.id });
      locationIds.set(loc.code, row.id);
    }
    const loc = (code: string) => locationIds.get(code)!;

    const productIds = new Map<string, number>();
    let variantCount = 0;

    for (const [i, p] of data.products.entries()) {
      const categoryId = categoryIds.get(p.category);
      if (!categoryId) throw new Error(`Categoría desconocida: ${p.category}`);
      const universeId = p.universe ? universeIds.get(p.universe) : null;
      if (p.universe && !universeId) throw new Error(`Universo desconocido: ${p.universe}`);

      const slug = slugify(p.name);
      const [product] = await tx
        .insert(s.products)
        .values({
          slug,
          name: p.name,
          summary: p.summary,
          description: p.description,
          categoryId,
          universeId,
          rarity: p.rarity,
        })
        .returning({ id: s.products.id });
      productIds.set(p.name, product.id);

      await tx.insert(s.productImages).values([
        { productId: product.id, src: `/arte/${slug}/1.svg`, alt: `Ilustración de ${p.name}`, position: 0 },
        { productId: product.id, src: `/arte/${slug}/2.svg`, alt: `Detalle de ${p.name}`, position: 1 },
      ]);

      if (p.tags.length) {
        await tx
          .insert(s.productTags)
          .values(p.tags.map((t) => ({ productId: product.id, tagId: tagIds.get(t)! })));
      }

      for (const [j, [label, price, compareAt]] of p.variants.entries()) {
        const [variant] = await tx
          .insert(s.productVariants)
          .values({
            productId: product.id,
            sku: skuFor(i, j, p.category),
            label,
            priceCents: cents(price),
            compareAtCents: compareAt ? cents(compareAt) : null,
            isDefault: j === 0,
            position: j,
          })
          .returning({ id: s.productVariants.id });
        variantCount++;

        const plan = p.stock ?? "ok";
        if (plan === "ok") {
          await tx.insert(s.stockLevels).values([
            { variantId: variant.id, locationId: loc("DESVAN"), quantity: between(2, 12) },
            { variantId: variant.id, locationId: loc("ALM-PUERTO"), quantity: between(0, 30) },
          ]);
        } else if (plan === "low") {
          await tx
            .insert(s.stockLevels)
            .values({ variantId: variant.id, locationId: loc("DESVAN"), quantity: between(1, 2) });
        } else {
          // agotado o en preventa: stock a cero y un envío en camino que se puede reservar
          await tx
            .insert(s.stockLevels)
            .values({ variantId: variant.id, locationId: loc("DESVAN"), quantity: 0 });
          const from = plan === "pre" ? loc(p.supplier) : rand() < 0.5 ? loc("BOTICA") : loc("ALM-PUERTO");
          const shipment = {
            variantId: variant.id,
            fromLocationId: from,
            toLocationId: loc("DESVAN"),
            quantity: between(4, 15),
            expectedOn: daysFromNow(plan === "pre" ? between(20, 60) : between(3, 12)),
          };
          await tx.insert(s.incomingShipments).values(shipment);

          // algunas ya tienen gente apuntada (el token se tira: nadie puede abrir estas reservas)
          if (rand() < 0.4) {
            const [fullName, email] = FAKE_PEOPLE[between(0, FAKE_PEOPLE.length - 1)];
            const [r] = await tx
              .insert(s.reservations)
              .values({
                code: newPublicCode("RV"),
                accessTokenHash: newAccessToken().hash,
                variantId: variant.id,
                originLocationId: from,
                email,
                fullName,
                quantity: between(1, 2),
                expectedOn: shipment.expectedOn,
              })
              .returning({ id: s.reservations.id });
            await tx
              .insert(s.reservationEvents)
              .values({ reservationId: r.id, toStatus: "active", actor: "customer", note: "Reserva hecha" });
          }
        }
      }
    }

    for (const r of data.reviews) {
      const productId = productIds.get(r.product);
      if (!productId) throw new Error(`Reseña de un producto que no existe: ${r.product}`);
      await tx.insert(s.reviews).values({
        productId,
        authorName: r.author,
        rating: r.rating,
        title: r.title,
        body: r.body,
        status: "published",
      });
    }

    console.log(
      `Seed listo: ${data.products.length} productos, ${variantCount} variantes, ${data.reviews.length} reseñas.`,
    );
  });
}
