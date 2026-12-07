import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { productVariants } from "./catalog";
import { customers } from "./customers";
import { locations } from "./stock";

export const orderStatus = pgEnum("order_status", [
  "pending",
  "preparing",
  "shipped",
  "delivered",
  "cancelled",
]);

export const reservationStatus = pgEnum("reservation_status", [
  "active",
  "ready",
  "completed",
  "cancelled",
  "expired",
]);

export const actor = pgEnum("actor", ["customer", "admin", "system"]);

export const carts = pgTable(
  "carts",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "cascade" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("carts_customer_idx").on(t.customerId)],
);

export const cartItems = pgTable(
  "cart_items",
  {
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    quantity: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.cartId, t.variantId] }),
    check("cart_items_quantity_range", sql`${t.quantity} between 1 and 20`),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    code: text().notNull().unique(),
    accessTokenHash: text("access_token_hash").notNull().unique(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    email: text().notNull(),
    fullName: text("full_name").notNull(),
    // la dirección se copia: si el cliente la cambia luego, el pedido no debe cambiar
    line1: text().notNull(),
    line2: text(),
    city: text().notNull(),
    province: text().notNull(),
    postalCode: text("postal_code").notNull(),
    country: text().notNull().default("ES"),
    status: orderStatus().notNull().default("pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_email_idx").on(sql`lower(${t.email})`),
    index("orders_customer_idx").on(t.customerId),
    index("orders_status_idx").on(t.status, t.createdAt),
    check("orders_total_adds_up", sql`${t.totalCents} = ${t.subtotalCents} + ${t.shippingCents}`),
    check("orders_amounts_positive", sql`${t.subtotalCents} > 0 and ${t.shippingCents} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    // precio y nombres tal y como estaban al comprar
    productName: text("product_name").notNull(),
    variantLabel: text("variant_label").notNull(),
    sku: text().notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer().notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
    check("order_items_price_positive", sql`${t.unitPriceCents} > 0`),
  ],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatus("from_status"),
    toStatus: orderStatus("to_status").notNull(),
    actor: actor().notNull(),
    note: text(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

export const reservations = pgTable(
  "reservations",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    code: text().notNull().unique(),
    accessTokenHash: text("access_token_hash").notNull().unique(),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    originLocationId: integer("origin_location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    email: text().notNull(),
    fullName: text("full_name").notNull(),
    quantity: integer().notNull(),
    expectedOn: date("expected_on").notNull(),
    status: reservationStatus().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reservations_variant_idx").on(t.variantId, t.status),
    index("reservations_email_idx").on(sql`lower(${t.email})`),
    index("reservations_customer_idx").on(t.customerId),
    check("reservations_quantity_range", sql`${t.quantity} between 1 and 5`),
  ],
);

export const reservationEvents = pgTable(
  "reservation_events",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    reservationId: integer("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    fromStatus: reservationStatus("from_status"),
    toStatus: reservationStatus("to_status").notNull(),
    actor: actor().notNull(),
    note: text(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reservation_events_res_idx").on(t.reservationId, t.createdAt)],
);
