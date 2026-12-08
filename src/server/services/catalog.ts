import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import * as repo from "@/server/repositories/catalog";
import type { ProductListRow, Sort } from "@/server/repositories/catalog";
import { RAREZAS, type CatalogQuery, type Orden } from "@/server/validation/catalog";
import { availabilityOf, type Availability } from "./availability";

export const PAGE_SIZE = 12;

// El catálogo cambia poco (stock aparte). Lo cacheo unos minutos y lo invalido
// con la etiqueta "catalogo" cuando el panel o un pedido tocan productos o stock.
const TAG = "catalogo";

const SORTS: Record<Orden, Sort> = {
  destacados: "featured",
  relevancia: "relevance",
  novedades: "newest",
  "precio-asc": "price_asc",
  "precio-desc": "price_desc",
  nombre: "name",
};

export type CategoryNode = {
  id: number;
  slug: string;
  name: string;
  blurb: string | null;
  children: { id: number; slug: string; name: string }[];
};

export type ProductCardData = {
  slug: string;
  name: string;
  summary: string;
  rarity: repo.Rarity;
  categoryName: string;
  section: string;
  universeName: string | null;
  priceCents: number;
  hasPriceRange: boolean;
  compareAtCents: number | null;
  cover: string | null;
  availability: Availability;
};

function toCard(row: ProductListRow): ProductCardData {
  return {
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    rarity: row.rarity,
    categoryName: row.categoryName,
    section: row.section,
    universeName: row.universeName,
    priceCents: row.minPriceCents,
    hasPriceRange: row.maxPriceCents > row.minPriceCents,
    compareAtCents: row.compareAtCents,
    cover: row.cover,
    availability: availabilityOf(row.onHand, row.reservable, row.nextArrival),
  };
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG);

  const all = await repo.findAllCategories();
  return all
    .filter((c) => c.parentId === null)
    .map((top) => ({
      id: top.id,
      slug: top.slug,
      name: top.name,
      blurb: top.blurb,
      children: all
        .filter((c) => c.parentId === top.id)
        .map(({ id, slug, name }) => ({ id, slug, name })),
    }));
}

export async function getFilterOptions() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG);

  const [universes, tags] = await Promise.all([repo.findAllUniverses(), repo.findAllTags()]);
  return { universes, tags };
}

export type CatalogPage = {
  items: ProductCardData[];
  total: number;
  page: number;
  pages: number;
  category: CategoryNode | null;
};

// categorySlug viene de la ruta (/tienda/figuras); query de la URL ya validada.
export async function listCatalog(categorySlug: string | null, query: CatalogQuery): Promise<CatalogPage | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG);

  const tree = await getCategoryTree();
  let category: CategoryNode | null = null;
  let categoryIds: number[] | undefined;

  if (categorySlug) {
    category = tree.find((c) => c.slug === categorySlug) ?? null;
    if (!category) return null;
    const subs = category.children.filter((c) => query.sub.includes(c.slug));
    categoryIds = subs.length ? subs.map((c) => c.id) : [category.id, ...category.children.map((c) => c.id)];
  } else if (query.sub.length) {
    const allSubs = tree.flatMap((c) => c.children);
    categoryIds = allSubs.filter((c) => query.sub.includes(c.slug)).map((c) => c.id);
  }

  const sort = SORTS[query.orden ?? (query.q ? "relevancia" : "destacados")];
  const { rows, total } = await repo.findProducts(
    {
      categoryIds,
      universeSlugs: query.universo,
      rarities: query.rareza.map((r) => RAREZAS[r]),
      tagSlugs: query.etiqueta,
      availability: query.disp === "stock" ? "in_stock" : query.disp === "reserva" ? "reservable" : undefined,
      minCents: query.min !== undefined ? Math.round(query.min * 100) : undefined,
      maxCents: query.max !== undefined ? Math.round(query.max * 100) : undefined,
      search: query.q,
    },
    sort,
    { limit: PAGE_SIZE, offset: (query.pagina - 1) * PAGE_SIZE },
  );

  return {
    items: rows.map(toCard),
    total,
    page: query.pagina,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    category,
  };
}

export async function getProductPage(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG, `producto:${slug}`);

  const product = await repo.findProductBySlug(slug);
  if (!product) return null;

  const tree = await getCategoryTree();
  const parent = tree.find(
    (c) => c.id === product.categoryParentId || c.id === product.categoryId,
  );
  const related = await repo.findRelatedProducts(product.id, product.universeId, product.categoryId);

  const ratings = product.reviews.map((r) => r.rating);
  const average = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;

  return {
    ...product,
    parentCategory: parent ? { slug: parent.slug, name: parent.name } : null,
    variants: product.variants.map((v) => ({
      ...v,
      availability: availabilityOf(v.onHand, Math.max(v.incoming - v.reserved, 0), v.nextArrival),
    })),
    rating: average === null ? null : { average: Math.round(average * 10) / 10, count: ratings.length },
    related: related.map(toCard),
  };
}

export type ProductPageData = NonNullable<Awaited<ReturnType<typeof getProductPage>>>;

// Lo más nuevo, pero repartido: una de cada sección por turno, para que la portada
// no salgan ocho fundas seguidas cuando llega un envío de accesorios.
function mixSections(cards: ProductCardData[], limit: number) {
  const queues = new Map<string, ProductCardData[]>();
  for (const c of cards) queues.set(c.section, [...(queues.get(c.section) ?? []), c]);
  const out: ProductCardData[] = [];
  while (out.length < limit && [...queues.values()].some((q) => q.length)) {
    for (const q of queues.values()) {
      const next = q.shift();
      if (next && out.length < limit) out.push(next);
    }
  }
  return out;
}

export async function getHomeData() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG);

  const [featured, novelties, upcoming, tree] = await Promise.all([
    repo.findProducts({ rarities: ["epic"], availability: "in_stock" }, "featured", { limit: 1, offset: 0 }),
    repo.findProducts({ availability: "in_stock" }, "newest", { limit: 40, offset: 0 }),
    repo.findUpcomingReservables(4),
    getCategoryTree(),
  ]);

  return {
    featured: featured.rows[0] ? { ...toCard(featured.rows[0]), summaryLong: featured.rows[0].summary } : null,
    novelties: mixSections(novelties.rows.map(toCard), 8),
    upcoming: upcoming.map(toCard),
    categories: tree,
  };
}

export async function getArtInfo(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(TAG);
  return repo.findArtInfo(slug);
}

export async function getSitemapData() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG);
  const [productRows, tree] = await Promise.all([repo.findSitemapProducts(), getCategoryTree()]);
  return { products: productRows, categories: tree.map((c) => c.slug) };
}
