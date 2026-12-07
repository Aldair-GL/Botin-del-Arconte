import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { products } from "./catalog";

export const reviewStatus = pgEnum("review_status", ["pending", "published", "hidden"]);

export const customers = pgTable(
  "customers",
  {
    id: uuid().primaryKey().defaultRandom(),
    email: text().notNull(),
    name: text().notNull(),
    passwordHash: text("password_hash").notNull(),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("customers_email_idx").on(sql`lower(${t.email})`)],
);

// Sesiones de clientes y del admin. Del token solo guardamos el hash.
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "cascade" }),
    isAdmin: boolean("is_admin").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("sessions_customer_idx").on(t.customerId),
    check("sessions_has_owner", sql`${t.isAdmin} or ${t.customerId} is not null`),
  ],
);

export const addresses = pgTable(
  "addresses",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    label: text().notNull().default("Casa"),
    fullName: text("full_name").notNull(),
    line1: text().notNull(),
    line2: text(),
    city: text().notNull(),
    province: text().notNull(),
    postalCode: text("postal_code").notNull(),
    country: text().notNull().default("ES"),
    isDefault: boolean("is_default").notNull().default(false),
  },
  (t) => [
    index("addresses_customer_idx").on(t.customerId),
    uniqueIndex("addresses_one_default_idx").on(t.customerId).where(sql`${t.isDefault}`),
  ],
);

export const wishlists = pgTable("wishlists", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  customerId: uuid("customer_id")
    .notNull()
    .unique()
    .references(() => customers.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    wishlistId: integer("wishlist_id")
      .notNull()
      .references(() => wishlists.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.wishlistId, t.productId] })],
);

export const reviews = pgTable(
  "reviews",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: smallint().notNull(),
    title: text().notNull(),
    body: text().notNull(),
    status: reviewStatus().notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reviews_product_idx").on(t.productId, t.status),
    unique("reviews_one_per_customer").on(t.productId, t.customerId),
    check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  ],
);

export const accountTokenPurpose = pgEnum("account_token_purpose", ["verify_email", "reset_password"]);

// Enlaces de un solo uso que se mandan por correo (verificar el correo, cambiar la contraseña).
export const accountTokens = pgTable(
  "account_tokens",
  {
    tokenHash: text("token_hash").primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    purpose: accountTokenPurpose().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_tokens_customer_idx").on(t.customerId, t.purpose)],
);
