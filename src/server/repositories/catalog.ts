import "server-only";
import { and, asc, desc, eq, exists, gt, inArray, ne, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  categories,
  productImages,
  productTags,
  products,
  productVariants,
  reviews,
  tags,
  universes,
  variantAvailability,
} from "@/server/db/schema";

export type Rarity = "common" | "rare" | "epic";
export type Sort = "featured" | "relevance" | "newest" | "price_asc" | "price_desc" | "name";

export type ProductFilters = {
  categoryIds?: number[];
  universeSlugs?: string[];
  rarities?: Rarity[];
  tagSlugs?: string[];
  availability?: "in_stock" | "reservable";
  minCents?: number;
  maxCents?: number;
  search?: string;
};

// ── agregados por producto (todas las consultas de listado los usan) ──
const minPrice = sql<number>`min(${productVariants.priceCents})::int`;
const maxPrice = sql<number>`max(${productVariants.priceCents})::int`;
const compareAt = sql<number | null>`max(${productVariants.compareAtCents})::int`;
const onHand = sql<number>`sum(${variantAvailability.onHand})::int`;
const reservable = sql<number>`sum(greatest(${variantAvailability.incoming} - ${variantAvailability.reserved}, 0))::int`;
const nextArrival = sql<string | null>`min(${variantAvailability.nextArrival})::text`;
const cover = sql<string | null>`(
  select pi.src from ${productImages} pi where pi.product_id = ${products.id} order by pi.position limit 1
)`;

// la sección es la categoría de arriba del todo (cartas, figuras…); da el color de la ficha
const section = sql<string>`coalesce((select c2.slug from ${categories} c2 where c2.id = ${categories.parentId}), ${categories.slug})`;

const listColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  summary: products.summary,
  rarity: products.rarity,
  categorySlug: categories.slug,
  categoryName: categories.name,
  section,
  universeSlug: universes.slug,
  universeName: universes.name,
  minPriceCents: minPrice,
  maxPriceCents: maxPrice,
  compareAtCents: compareAt,
  onHand,
  reservable,
  nextArrival,
  cover,
};

function searchCondition(q: string): SQL {
  // texto completo en español (raíces: "croqueta" encuentra "croquetas")
  // o parecido por trigramas, para las erratas ("polila" → "polilla")
  return sql`(${products.searchVector} @@ websearch_to_tsquery('spanish', ${q}) or ${q.toLowerCase()} <% lower(${products.name}))`;
}

function baseListQuery(db: Awaited<ReturnType<typeof getDb>>, filters: ProductFilters) {
  const where: SQL[] = [eq(products.status, "active")];

  if (filters.categoryIds?.length) where.push(inArray(products.categoryId, filters.categoryIds));
  if (filters.universeSlugs?.length) where.push(inArray(universes.slug, filters.universeSlugs));
  if (filters.rarities?.length) where.push(inArray(products.rarity, filters.rarities));
  if (filters.search) where.push(searchCondition(filters.search));
  if (filters.tagSlugs?.length) {
    where.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(productTags)
          .innerJoin(tags, eq(tags.id, productTags.tagId))
          .where(and(eq(productTags.productId, products.id), inArray(tags.slug, filters.tagSlugs))),
      ),
    );
  }

  const having: SQL[] = [];
  if (filters.availability === "in_stock") having.push(sql`${onHand} > 0`);
  if (filters.availability === "reservable") having.push(sql`${onHand} = 0 and ${reservable} > 0`);
  if (filters.minCents !== undefined) having.push(sql`${minPrice} >= ${filters.minCents}`);
  if (filters.maxCents !== undefined) having.push(sql`${minPrice} <= ${filters.maxCents}`);

  return { where: and(...where), having: having.length ? and(...having) : undefined };
}

function orderFor(sort: Sort, search?: string): SQL[] {
  switch (sort) {
    case "relevance":
      if (search) {
        return [
          desc(sql`ts_rank(${products.searchVector}, websearch_to_tsquery('spanish', ${search}))`),
          desc(sql`word_similarity(${search.toLowerCase()}, lower(${products.name}))`),
          asc(products.id),
        ];
      }
      return orderFor("featured");
    case "newest":
      return [desc(products.createdAt), desc(products.id)];
    case "price_asc":
      return [asc(minPrice), asc(products.id)];
    case "price_desc":
      return [desc(minPrice), asc(products.id)];
    case "name":
      return [asc(products.name)];
    case "featured":
    default:
      // primero lo que se puede comprar ya, y dentro de eso, lo más raro
      return [desc(sql`${onHand} > 0`), desc(products.rarity), asc(products.id)];
  }
}

export async function findProducts(
  filters: ProductFilters,
  sort: Sort,
  page: { limit: number; offset: number },
) {
  const db = await getDb();
  const { where, having } = baseListQuery(db, filters);

  const rows = await db
    .select({ ...listColumns, total: sql<number>`count(*) over()::int` })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(universes, eq(universes.id, products.universeId))
    .innerJoin(variantAvailability, eq(variantAvailability.productId, products.id))
    .innerJoin(productVariants, eq(productVariants.id, variantAvailability.variantId))
    .where(where)
    .groupBy(products.id, categories.id, universes.id)
    .having(having)
    .orderBy(...orderFor(sort, filters.search))
    .limit(page.limit)
    .offset(page.offset);

  return { rows, total: rows[0]?.total ?? 0 };
}

export async function findAllCategories() {
  const db = await getDb();
  return db
    .select({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      blurb: categories.blurb,
    })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.id));
}

export async function findAllUniverses() {
  const db = await getDb();
  return db
    .select({
      slug: universes.slug,
      name: universes.name,
      tagline: universes.tagline,
      accent: universes.accent,
    })
    .from(universes)
    .orderBy(asc(universes.name));
}

export async function findAllTags() {
  const db = await getDb();
  return db.select({ slug: tags.slug, name: tags.name }).from(tags).orderBy(asc(tags.name));
}

export async function findProductBySlug(slug: string) {
  const db = await getDb();
  const [product] = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      summary: products.summary,
      description: products.description,
      rarity: products.rarity,
      categoryId: categories.id,
      categorySlug: categories.slug,
      categoryName: categories.name,
      categoryParentId: categories.parentId,
      universeId: universes.id,
      universeSlug: universes.slug,
      universeName: universes.name,
      universeTagline: universes.tagline,
      universeAccent: universes.accent,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(universes, eq(universes.id, products.universeId))
    .where(and(eq(products.slug, slug), eq(products.status, "active")))
    .limit(1);

  if (!product) return null;

  const [variants, images, productTagRows, reviewRows] = await Promise.all([
    db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        label: productVariants.label,
        priceCents: productVariants.priceCents,
        compareAtCents: productVariants.compareAtCents,
        isDefault: productVariants.isDefault,
        onHand: variantAvailability.onHand,
        incoming: variantAvailability.incoming,
        reserved: variantAvailability.reserved,
        nextArrival: sql<string | null>`${variantAvailability.nextArrival}::text`,
      })
      .from(productVariants)
      .innerJoin(variantAvailability, eq(variantAvailability.variantId, productVariants.id))
      .where(and(eq(productVariants.productId, product.id), eq(productVariants.active, true)))
      .orderBy(asc(productVariants.position)),
    db
      .select({ src: productImages.src, alt: productImages.alt, variantId: productImages.variantId })
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(asc(productImages.position)),
    db
      .select({ slug: tags.slug, name: tags.name })
      .from(productTags)
      .innerJoin(tags, eq(tags.id, productTags.tagId))
      .where(eq(productTags.productId, product.id))
      .orderBy(asc(tags.name)),
    db
      .select({
        id: reviews.id,
        authorName: reviews.authorName,
        rating: reviews.rating,
        title: reviews.title,
        body: reviews.body,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .where(and(eq(reviews.productId, product.id), eq(reviews.status, "published")))
      .orderBy(desc(reviews.createdAt))
      .limit(20),
  ]);

  return { ...product, variants, images, tags: productTagRows, reviews: reviewRows };
}

// Relacionados: primero del mismo universo, luego de la misma categoría.
export async function findRelatedProducts(
  productId: number,
  universeId: number | null,
  categoryId: number,
  limit = 4,
) {
  const db = await getDb();
  const sameUniverse = universeId ? sql`${products.universeId} = ${universeId}` : sql`false`;
  return db
    .select(listColumns)
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(universes, eq(universes.id, products.universeId))
    .innerJoin(variantAvailability, eq(variantAvailability.productId, products.id))
    .innerJoin(productVariants, eq(productVariants.id, variantAvailability.variantId))
    .where(
      and(
        eq(products.status, "active"),
        ne(products.id, productId),
        sql`(${sameUniverse} or ${products.categoryId} = ${categoryId})`,
      ),
    )
    .groupBy(products.id, categories.id, universes.id)
    // sin universo no se ordena por él: Postgres no acepta una constante ("false") en ORDER BY
    .orderBy(...(universeId ? [desc(sameUniverse)] : []), desc(sql`${onHand} > 0`), asc(products.id))
    .limit(limit);
}

// Lo que viene de camino y aún se puede reservar, ordenado por fecha de llegada.
export async function findUpcomingReservables(limit = 4) {
  const db = await getDb();
  return db
    .select(listColumns)
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(universes, eq(universes.id, products.universeId))
    .innerJoin(variantAvailability, eq(variantAvailability.productId, products.id))
    .innerJoin(productVariants, eq(productVariants.id, variantAvailability.variantId))
    .where(eq(products.status, "active"))
    .groupBy(products.id, categories.id, universes.id)
    .having(and(sql`${onHand} = 0`, gt(reservable, 0)))
    .orderBy(asc(nextArrival))
    .limit(limit);
}

export async function findArtInfo(slug: string) {
  const db = await getDb();
  const parent = sql<string>`coalesce((select c2.slug from ${categories} c2 where c2.id = ${categories.parentId}), ${categories.slug})`;
  const [row] = await db
    .select({
      name: products.name,
      rarity: products.rarity,
      categorySlug: categories.slug,
      topCategorySlug: parent,
      accent: universes.accent,
      universeSlug: universes.slug,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(universes, eq(universes.id, products.universeId))
    .where(eq(products.slug, slug))
    .limit(1);
  return row ?? null;
}

export type ProductListRow = Omit<Awaited<ReturnType<typeof findProducts>>["rows"][number], "total">;

export async function findSitemapProducts() {
  const db = await getDb();
  return db
    .select({ slug: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .where(eq(products.status, "active"))
    .orderBy(asc(products.slug));
}
