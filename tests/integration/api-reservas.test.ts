import { and, eq, gt, gte, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as reserve } from "@/app/api/reservas/route";
import { DELETE as cancel, GET as getReservation } from "@/app/api/reservas/[token]/route";
import { getDb } from "@/server/db";
import { variantAvailability } from "./schema";
import { migrateDb } from "../../scripts/lib/migrate-db";
import { seedDb } from "../../scripts/lib/seed-db";

vi.mock("next/cache", () => ({
  io: async () => {},
  cacheLife: () => {},
  cacheTag: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
}));

process.env.DATABASE_URL = "pglite:memory";

const BASE = "http://localhost:3000";
const person = { fullName: "Ana Prueba", email: "ana@example.test" };

// cada test con su IP, para no chocar con el límite de peticiones
let ipCounter = 0;
const newIp = () => `10.0.0.${++ipCounter}`;

const post = (body: unknown, ip = newIp()) =>
  reserve(
    new Request(BASE + "/api/reservas", {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE, "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );
const ctx = (token: string) => ({ params: Promise.resolve({ token }) });

async function availability(variantId: number) {
  const db = await getDb();
  const [row] = await db.select().from(variantAvailability).where(eq(variantAvailability.variantId, variantId));
  return row;
}

let reservable: number;
let inStock: number;

beforeAll(async () => {
  const db = await getDb();
  await migrateDb(db, "pglite");
  await seedDb(db);
  const free = sql`${variantAvailability.incoming} - ${variantAvailability.reserved}`;
  [{ id: reservable }] = await db
    .select({ id: variantAvailability.variantId })
    .from(variantAvailability)
    .where(and(eq(variantAvailability.onHand, 0), gte(free, 3)))
    .limit(1);
  [{ id: inStock }] = await db
    .select({ id: variantAvailability.variantId })
    .from(variantAvailability)
    .where(gt(variantAvailability.onHand, 0))
    .limit(1);
}, 60_000);

describe("API de reservas", () => {
  it("reservar aparta unidades, se puede consultar y al cancelar quedan libres", async () => {
    const before = await availability(reservable);

    const res = await post({ ...person, variantId: reservable, quantity: 2 });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.code).toMatch(/^RV-[2-9A-HJKMNP-Z]{6}$/);
    expect((await availability(reservable)).reserved).toBe(before.reserved + 2);

    const token = body.trackingUrl.split("/").pop();
    const seen = await (await getReservation(new Request(BASE + body.trackingUrl), ctx(token))).json();
    expect(seen).toMatchObject({ code: body.code, status: "active", quantity: 2, canCancel: true });

    const del = await cancel(new Request(BASE + body.trackingUrl, { method: "DELETE" }), ctx(token));
    expect(del.status).toBe(200);
    expect((await availability(reservable)).reserved).toBe(before.reserved);
  });

  it("no deja reservar más de lo que viene de camino", async () => {
    const a = await availability(reservable);
    const free = a.incoming - a.reserved;
    // se aparta todo lo libre en tandas de 5 como mucho
    for (let left = free; left > 0; left -= 5) {
      const r = await post({ ...person, variantId: reservable, quantity: Math.min(5, left) });
      expect(r.status).toBe(201);
    }
    const extra = await post({ ...person, variantId: reservable, quantity: 1 });
    expect(extra.status).toBe(409);
  });

  it("si hay unidades en tienda, toca comprar y no reservar", async () => {
    const res = await post({ ...person, variantId: inStock, quantity: 1 });
    expect(res.status).toBe(403);
  });

  it("valida cantidad y correo", async () => {
    const res = await post({ fullName: "X", email: "no-es-un-correo", variantId: reservable, quantity: 9 });
    expect(res.status).toBe(400);
    const { fields } = await res.json();
    expect(Object.keys(fields).sort()).toEqual(["email", "quantity"]);
  });

  it("corta al sexto intento seguido desde la misma IP", async () => {
    const ip = newIp();
    const bad = { fullName: "X", email: "x", variantId: reservable, quantity: 1 };
    for (let i = 0; i < 5; i++) expect((await post(bad, ip)).status).toBe(400);
    expect((await post(bad, ip)).status).toBe(429);
  });
});
