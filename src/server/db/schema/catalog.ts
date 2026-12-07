import { sql, type SQL } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

export const rarity = pgEnum("rarity", ["common", "rare", "epic"]);
export const productStatus = pgEnum("product_status", ["active", "draft", "retired"]);

export const categories = pgTable(
  "categories",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    parentId: integer("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "restrict",
    }),
    slug: text().notNull().unique(),
    name: text().notNull(),
    blurb: text(),
    position: smallint().notNull().default(0),
  },
  (t) => [
    index("categories_parent_idx").on(t.parentId),
    check("categories_not_own_parent", sql`${t.parentId} is null or ${t.parentId} <> ${t.id}`),
  ],
);

// Franquicias inventadas. Lo llamo "universe" para no confundirlo con una marca real.
export const universes = pgTable("universes", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  tagline: text().notNull(),
  description: text().notNull(),
  // color de acento para las ilustraciones generadas
  accent: text().notNull(),
});

export const products = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    summary: text().notNull(),
    description: text().notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    universeId: integer("universe_id").references(() => universes.id, { onDelete: "set null" }),
    rarity: rarity().notNull().default("common"),
    status: productStatus().notNull().default("active"),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`setweight(to_tsvector('spanish', coalesce(name, '')), 'A') || setweight(to_tsvector('spanish', coalesce(summary, '')), 'B') || setweight(to_tsvector('spanish', coalesce(description, '')), 'C')`,
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_universe_idx").on(t.universeId),
    index("products_rarity_idx").on(t.rarity),
    index("products_search_idx").using("gin", t.searchVector),
    index("products_name_trgm_idx").using("gin", sql`lower(${t.name}) gin_trgm_ops`),
  ],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text().notNull().unique(),
    label: text().notNull(),
    // siempre en céntimos: los floats y el dinero no se llevan
    priceCents: integer("price_cents").notNull(),
    compareAtCents: integer("compare_at_cents"),
    isDefault: boolean("is_default").notNull().default(false),
    position: smallint().notNull().default(0),
    active: boolean().notNull().default(true),
  },
  (t) => [
    index("variants_product_idx").on(t.productId),
    index("variants_price_idx").on(t.priceCents),
    uniqueIndex("variants_one_default_idx").on(t.productId).where(sql`${t.isDefault}`),
    check("variants_price_positive", sql`${t.priceCents} > 0`),
    check(
      "variants_compare_above_price",
      sql`${t.compareAtCents} is null or ${t.compareAtCents} > ${t.priceCents}`,
    ),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    // las imágenes son ilustraciones SVG generadas: "src" apunta a /arte/...
    src: text().notNull(),
    alt: text().notNull(),
    position: smallint().notNull().default(0),
  },
  (t) => [index("images_product_idx").on(t.productId, t.position)],
);

export const tags = pgTable("tags", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  name: text().notNull(),
});

export const productTags = pgTable(
  "product_tags",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.tagId] }), index("product_tags_tag_idx").on(t.tagId)],
);
