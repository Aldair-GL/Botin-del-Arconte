import { and, asc, eq, gt, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { hashPassword } from "@/server/auth/passwords";
import { getDb } from "@/server/db";
import { reservations } from "@/server/db/schema/sales";
import { incomingShipments, locations } from "@/server/db/schema/stock";
import {
  adminSetOrderStatus,
  adminSetReservationStatus,
  adminSetStock,
  receiveShipment,
} from "@/server/services/admin";
import { listConversations, listOrders } from "@/server/repositories/admin";
import { addToCart } from "@/server/services/cart";
import { placeOrder } from "@/server/services/orders";
import { placeReservation } from "@/server/services/reservations";
import { ordersTable, variantAvailability } from "./schema";
import { migrateDb } from "../../scripts/lib/migrate-db";
import { seedDb } from "../../scripts/lib/seed-db";

vi.mock("next/cache", () => ({
  io: async () => {},
  cacheLife: () => {},
  cacheTag: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const sent: { to: string; template: string }[] = [];
vi.mock("@/server/services/email", () => ({
  sendEmail: async (e: (typeof sent)[number]) => {
    sent.push(e);
    return "simulated";
  },
  emailIsSimulated: () => true,
}));

process.env.DATABASE_URL = "pglite:memory";
process.env.ADMIN_EMAIL = "tienda@example.test";

const address = {
  fullName: "Leo Panel",
  email: "leo@example.test",
  line1: "Calle Inventada 2",
  line2: null,
  city: "Soria",
  province: "Soria",
  postalCode: "42001",
  simulation: true,
};

async function availability(variantId: number) {
  const db = await getDb();
  const [row] = await db.select().from(variantAvailability).where(eq(variantAvailability.variantId, variantId));
  return row;
}

let inStock: number;

beforeAll(async () => {
  // antes de que env() se lea por primera vez
  process.env.ADMIN_PASSWORD_HASH = Buffer.from(await hashPassword("frase de prueba del panel")).toString("base64");
  const db = await getDb();
  await migrateDb(db, "pglite");
  await seedDb(db);
  [{ id: inStock }] = await db
    .select({ id: variantAvailability.variantId })
    .from(variantAvailability)
    .where(gt(variantAvailability.onHand, 2))
    .limit(1);
}, 60_000);

describe("panel: credenciales", () => {
  it("solo entra con el correo y la contraseña buenos, y el error es el mismo", async () => {
    const { checkAdminCredentials } = await import("@/server/auth/admin");
    await expect(checkAdminCredentials(" Tienda@Example.test ", "frase de prueba del panel")).resolves.toBeUndefined();
    const a = await checkAdminCredentials("otro@example.test", "frase de prueba del panel").catch((e: Error) => e.message);
    const b = await checkAdminCredentials("tienda@example.test", "contraseña mala").catch((e: Error) => e.message);
    expect(a).toBe(b);
  });
});

describe("panel: pedidos", () => {
  it("sigue el orden de estados y avisa al enviar", async () => {
    const cartId = await addToCart(null, inStock, 1);
    const { code } = await placeOrder(cartId, address as never);

    await expect(adminSetOrderStatus(code, "delivered", null)).rejects.toMatchObject({ code: "not_allowed" });
    await adminSetOrderStatus(code, "preparing", null);
    await adminSetOrderStatus(code, "shipped", null);
    expect(sent.at(-1)).toMatchObject({ to: "leo@example.test", template: "order_status" });
    // enviado ya no se cancela
    await expect(adminSetOrderStatus(code, "cancelled", null)).rejects.toMatchObject({ code: "not_allowed" });
  });

  it("cancelar devuelve las unidades", async () => {
    const before = (await availability(inStock)).onHand;
    const cartId = await addToCart(null, inStock, 2);
    const { code } = await placeOrder(cartId, address as never);
    expect((await availability(inStock)).onHand).toBe(before - 2);

    await adminSetOrderStatus(code, "cancelled", "Se nos cayó la caja");
    expect((await availability(inStock)).onHand).toBe(before);
    const db = await getDb();
    const [o] = await db.select({ status: ordersTable.status }).from(ordersTable).where(eq(ordersTable.code, code));
    expect(o.status).toBe("cancelled");
  });
});

describe("panel: listados", () => {
  it("cuenta las unidades de cada pedido y lista conversaciones sin romperse", async () => {
    const cartId = await addToCart(null, inStock, 3);
    const { code } = await placeOrder(cartId, address as never);
    const row = (await listOrders(null, 1)).find((o) => o.code === code);
    expect(row?.units).toBe(3);
    await expect(listConversations(1)).resolves.toBeInstanceOf(Array);
  });
});

describe("panel: stock", () => {
  it("valida la cantidad y el sitio", async () => {
    const db = await getDb();
    const [supplier] = await db.select({ id: locations.id }).from(locations).where(eq(locations.kind, "supplier")).limit(1);
    const [store] = await db.select({ id: locations.id }).from(locations).where(eq(locations.kind, "store")).limit(1);

    await expect(adminSetStock(inStock, store.id, -1)).rejects.toMatchObject({ code: "invalid" });
    await expect(adminSetStock(inStock, store.id, 1.5)).rejects.toMatchObject({ code: "invalid" });
    await expect(adminSetStock(inStock, store.id, 10_000)).rejects.toMatchObject({ code: "invalid" });
    await expect(adminSetStock(inStock, supplier.id, 3)).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("panel: recibir un envío", () => {
  it("aparta lo de las reservas por orden, el resto se vende, y cancelar una lista lo devuelve", async () => {
    const db = await getDb();
    // un envío en camino de una variante sin stock
    const [ship] = await db
      .select({ id: incomingShipments.id, variantId: incomingShipments.variantId, quantity: incomingShipments.quantity })
      .from(incomingShipments)
      .innerJoin(variantAvailability, eq(variantAvailability.variantId, incomingShipments.variantId))
      .where(and(eq(incomingShipments.status, "in_transit"), eq(variantAvailability.onHand, 0), sql`${incomingShipments.quantity} >= 3`))
      .orderBy(asc(incomingShipments.expectedOn))
      .limit(1);
    const v = ship.variantId;

    // solo nuestra reserva en la cola, para que las cuentas sean claras
    await db
      .update(reservations)
      .set({ status: "cancelled" })
      .where(and(eq(reservations.variantId, v), eq(reservations.status, "active")));
    const mine = await placeReservation({ variantId: v, quantity: 2, fullName: "Ines Cola", email: "ines@example.test" });
    const before = await availability(v);
    expect(before.reserved).toBe(2);

    const result = await receiveShipment(ship.id);
    expect(result).toEqual({ ready: 1, sellable: ship.quantity - 2 });
    expect(sent.at(-1)).toMatchObject({ to: "ines@example.test", template: "reservation_ready" });

    const after = await availability(v);
    expect(after.onHand).toBe(before.onHand + ship.quantity - 2); // lo apartado no se vende
    expect(after.reserved).toBe(0); // ya no cuenta como reserva activa
    expect(after.incoming).toBe(before.incoming - ship.quantity);

    // dos veces el mismo envío, no
    await expect(receiveShipment(ship.id)).rejects.toMatchObject({ code: "not_allowed" });

    // la reserva lista se cancela: sus 2 unidades vuelven al mostrador
    await adminSetReservationStatus(mine.code, "cancelled");
    expect((await availability(v)).onHand).toBe(after.onHand + 2);
    // y una cancelada ya no admite más cambios
    await expect(adminSetReservationStatus(mine.code, "completed")).rejects.toMatchObject({ code: "not_allowed" });
  });
});
