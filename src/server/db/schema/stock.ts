import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { productVariants } from "./catalog";

export const locationKind = pgEnum("location_kind", ["store", "warehouse", "supplier"]);
export const shipmentStatus = pgEnum("shipment_status", ["in_transit", "received", "cancelled"]);

export const suppliers = pgTable("suppliers", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
  leadDays: smallint("lead_days").notNull().default(14),
  notes: text(),
});

export const locations = pgTable(
  "locations",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    code: text().notNull().unique(),
    name: text().notNull(),
    kind: locationKind().notNull(),
    supplierId: integer("supplier_id").references(() => suppliers.id, { onDelete: "restrict" }),
  },
  (t) => [
    // un "proveedor" como ubicación siempre apunta a su proveedor, y al revés
    check(
      "locations_supplier_matches_kind",
      sql`(${t.kind} = 'supplier') = (${t.supplierId} is not null)`,
    ),
  ],
);

export const stockLevels = pgTable(
  "stock_levels",
  {
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    locationId: integer("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    quantity: integer().notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.variantId, t.locationId] }),
    index("stock_location_idx").on(t.locationId),
    check("stock_not_negative", sql`${t.quantity} >= 0`),
  ],
);

// Mercancía que viene de camino (de otra tienda, del almacén o de un proveedor).
// Es lo que se puede reservar.
export const incomingShipments = pgTable(
  "incoming_shipments",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    fromLocationId: integer("from_location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    toLocationId: integer("to_location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "restrict" }),
    quantity: integer().notNull(),
    expectedOn: date("expected_on").notNull(),
    status: shipmentStatus().notNull().default("in_transit"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("shipments_variant_idx").on(t.variantId, t.status),
    check("shipments_quantity_positive", sql`${t.quantity} > 0`),
    check("shipments_different_places", sql`${t.fromLocationId} <> ${t.toLocationId}`),
  ],
);
