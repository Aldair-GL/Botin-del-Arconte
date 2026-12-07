import { date, integer, pgView, text, timestamp } from "drizzle-orm/pg-core";

// Vistas para el asistente (creadas a mano en drizzle/0005_asistente.sql).
// `.existing()`: drizzle-kit no las toca; aquí solo sirven para tener tipos.

export const vCatalogo = pgView("v_catalogo", {
  slug: text().notNull(),
  name: text().notNull(),
  summary: text().notNull(),
  categorySlug: text("category_slug").notNull(),
  categoryName: text("category_name").notNull(),
  sectionSlug: text("section_slug").notNull(),
  universeName: text("universe_name"),
  rarity: text().notNull(),
  searchVector: text("search_vector"),
  fromCents: integer("from_cents").notNull(),
  onHand: integer("on_hand").notNull(),
  reservable: integer().notNull(),
  nextArrival: date("next_arrival"),
}).existing();

export const vStock = pgView("v_stock", {
  slug: text().notNull(),
  sku: text().notNull(),
  label: text().notNull(),
  position: integer().notNull(),
  priceCents: integer("price_cents").notNull(),
  compareAtCents: integer("compare_at_cents"),
  onHand: integer("on_hand").notNull(),
  reservable: integer().notNull(),
  nextArrival: date("next_arrival"),
}).existing();

export const vEstadoPedido = pgView("v_estado_pedido", {
  code: text().notNull(),
  status: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  totalCents: integer("total_cents").notNull(),
  emailHash: text("email_hash").notNull(),
}).existing();

export const vPedidoLineas = pgView("v_pedido_lineas", {
  code: text().notNull(),
  productName: text("product_name").notNull(),
  variantLabel: text("variant_label").notNull(),
  quantity: integer().notNull(),
}).existing();

export const vEstadoReserva = pgView("v_estado_reserva", {
  code: text().notNull(),
  status: text().notNull(),
  quantity: integer().notNull(),
  expectedOn: date("expected_on").notNull(),
  productName: text("product_name").notNull(),
  variantLabel: text("variant_label").notNull(),
  emailHash: text("email_hash").notNull(),
}).existing();
