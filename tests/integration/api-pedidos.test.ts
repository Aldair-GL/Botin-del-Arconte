import { eq, gte } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as addLine } from "@/app/api/carrito/lineas/route";
import { POST as placeOrder } from "@/app/api/pedidos/route";
import { DELETE as cancelOrder, GET as getOrder } from "@/app/api/pedidos/[token]/route";
import { getDb } from "@/server/db";
import { outboundEmails, ordersTable, variantAvailability } from "./schema";
import { migrateDb } from "../../scripts/lib/migrate-db";
import { seedDb } from "../../scripts/lib/seed-db";

// Next no está corriendo: las funciones de caché no hacen nada aquí.
vi.mock("next/cache", () => ({
  io: async () => {},
  cacheLife: () => {},
  cacheTag: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
}));

// base en memoria, nueva en cada ejecución
process.env.DATABASE_URL = "pglite:memory";

const BASE = "http://localhost:3000";
const checkoutBody = {
  fullName: "Ana Prueba",
  email: "ana@example.test",
  line1: "Calle Falsa 123",
  city: "Madrid",
  province: "Madrid",
  postalCode: "28001",
  simulation: true,
};

function post(path: string, body: unknown, cookie?: string, extra: Record<string, string> = {}) {
  return new Request(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE, ...(cookie ? { cookie } : {}), ...extra },
    body: JSON.stringify(body),
  });
}

const ctx = (token: string) => ({ params: Promise.resolve({ token }) });

async function onHand(variantId: number) {
  const db = await getDb();
  const [row] = await db.select().from(variantAvailability).where(eq(variantAvailability.variantId, variantId));
  return row.onHand;
}

let variantId: number;

beforeAll(async () => {
  const db = await getDb();
  await migrateDb(db, "pglite");
  await seedDb(db);
  const [row] = await db
    .select({ id: variantAvailability.variantId })
    .from(variantAvailability)
    .where(gte(variantAvailability.onHand, 3))
    .limit(1);
  variantId = row.id;
}, 60_000);

async function cartWith(quantity: number) {
  const res = await addLine(post("/api/carrito/lineas", { variantId, quantity }));
  expect(res.status).toBe(200);
  const cookie = res.headers.get("set-cookie")!.split(";")[0];
  return { res, cookie };
}

describe("API de carrito y pedidos", () => {
  it("añadir al carrito crea la cookie y devuelve los totales", async () => {
    const { res, cookie } = await cartWith(2);
    expect(cookie).toMatch(/^botin_carrito=/);
    expect(res.headers.get("set-cookie")).toContain("HttpOnly");

    const cart = await res.json();
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0].quantity).toBe(2);
    expect(cart.totals.subtotalCents).toBe(cart.lines[0].unitPriceCents * 2);
  });

  it("checkout completo: descuenta stock, guarda solo el hash del token y se puede consultar y cancelar", async () => {
    const before = await onHand(variantId);
    const { cookie } = await cartWith(2);

    const res = await placeOrder(post("/api/pedidos", checkoutBody, cookie));
    expect(res.status).toBe(201);
    const order = await res.json();
    expect(order.code).toMatch(/^BA-/);
    expect(await onHand(variantId)).toBe(before - 2);

    const token = order.trackingUrl.split("/").pop();
    const db = await getDb();
    const [stored] = await db.select().from(ordersTable).where(eq(ordersTable.code, order.code));
    expect(JSON.stringify(stored)).not.toContain(token);

    // el correo queda apuntado como simulado (no hay clave de Resend en los tests)
    const mails = await db.select().from(outboundEmails).where(eq(outboundEmails.toEmail, checkoutBody.email));
    expect(mails.at(-1)?.status).toBe("simulated");

    const seen = await (await getOrder(new Request(BASE + order.trackingUrl), ctx(token))).json();
    expect(seen).toMatchObject({ code: order.code, status: "pending", canCancel: true });

    const del = await cancelOrder(new Request(BASE + order.trackingUrl, { method: "DELETE", headers: { origin: BASE } }), ctx(token));
    expect(del.status).toBe(200);
    expect(await onHand(variantId)).toBe(before);

    // una segunda cancelación ya no vale
    const again = await cancelOrder(new Request(BASE + order.trackingUrl, { method: "DELETE" }), ctx(token));
    expect(again.status).toBe(403);
  });

  it("no acepta pedidos sin marcar la simulación ni con el carrito vacío", async () => {
    const { cookie } = await cartWith(1);
    const sinCasilla = await placeOrder(post("/api/pedidos", { ...checkoutBody, simulation: false }, cookie));
    expect(sinCasilla.status).toBe(400);
    expect((await sinCasilla.json()).fields).toHaveProperty("simulation");

    const sinCarrito = await placeOrder(post("/api/pedidos", checkoutBody));
    expect(sinCarrito.status).toBe(409);
  });

  it("rechaza peticiones de otro origen y que no sean JSON", async () => {
    const ajena = await addLine(post("/api/carrito/lineas", { variantId, quantity: 1 }, undefined, { origin: "https://malvado.example" }));
    expect(ajena.status).toBe(403);

    const formulario = await addLine(
      new Request(BASE + "/api/carrito/lineas", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: `variantId=${variantId}&quantity=1`,
      }),
    );
    expect(formulario.status).toBe(400);
  });

  it("un token inventado da 404 sin tocar nada", async () => {
    const res = await getOrder(new Request(BASE + "/api/pedidos/x"), ctx("A".repeat(43)));
    expect(res.status).toBe(404);
  });
});
