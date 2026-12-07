import { eq, gt, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/asistente/route";
import { ask } from "@/server/assistant/service";
import { runTool } from "@/server/assistant/tools";
import { getDb } from "@/server/db";
import { assistantMessages } from "@/server/db/schema/misc";
import { addToCart } from "@/server/services/cart";
import { placeOrder } from "@/server/services/orders";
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
vi.mock("@/server/services/email", () => ({ sendEmail: async () => "simulated", emailIsSimulated: () => true }));

process.env.DATABASE_URL = "pglite:memory";

let orderCode: string;
let n = 0;
const client = () => `cliente-${++n}`;
const ctx = () => ({ secrets: new Map<string, string>(), client: client() });

beforeAll(async () => {
  const db = await getDb();
  await migrateDb(db, "pglite");
  await seedDb(db);
  const [{ id }] = await db
    .select({ id: variantAvailability.variantId })
    .from(variantAvailability)
    .where(gt(variantAvailability.onHand, 0))
    .limit(1);
  const cartId = await addToCart(null, id, 1);
  orderCode = (
    await placeOrder(cartId, {
      fullName: "Marta Secreta",
      email: "marta@example.test",
      line1: "Calle Escondida 7",
      line2: null,
      city: "Teruel",
      province: "Teruel",
      postalCode: "44001",
      simulation: true,
    } as never)
  ).code;
}, 60_000);

describe("rol de solo lectura", () => {
  it("las vistas del asistente no tienen columnas con datos personales", async () => {
    const db = await getDb();
    const res = (await db.execute(sql`
      select table_name, column_name from information_schema.columns
      where table_name in ('v_catalogo', 'v_stock', 'v_estado_pedido', 'v_pedido_lineas', 'v_estado_reserva')
    `)) as unknown as { rows: { column_name: string }[] };
    const cols = res.rows.map((r) => r.column_name);
    expect(cols.length).toBeGreaterThan(20);
    for (const personal of ["email", "full_name", "line1", "line2", "city", "postal_code", "access_token_hash", "customer_id"]) {
      expect(cols).not.toContain(personal);
    }
  });

  it("assistant_ro no puede leer tablas ni escribir", async () => {
    const db = await getDb();
    const asAssistant = (q: ReturnType<typeof sql>) =>
      db.transaction(async (tx) => {
        await tx.execute(sql`set local role assistant_ro`);
        await tx.execute(q);
      });
    await expect(asAssistant(sql`select email from orders`)).rejects.toThrow();
    await expect(asAssistant(sql`select * from customers`)).rejects.toThrow();
    await expect(asAssistant(sql`select * from sessions`)).rejects.toThrow();
    await expect(asAssistant(sql`update product_variants set price_cents = 1`)).rejects.toThrow();
    await expect(asAssistant(sql`select count(*) from v_catalogo`)).resolves.toBeUndefined();
  });
});

describe("herramientas", () => {
  it("buscar_productos encuentra cosas y respeta el presupuesto", async () => {
    const r = (await runTool("buscar_productos", { texto: "dados", precio_max_euros: 20 }, ctx())) as {
      productos: { enlace: string; desde: string }[];
    };
    expect(r.productos.length).toBeGreaterThan(0);
    expect(r.productos.length).toBeLessThanOrEqual(6);
    for (const p of r.productos) {
      expect(p.enlace).toMatch(/^\/producto\/[a-z0-9-]+$/);
      expect(Number(p.desde.replace(/[^\d,]/g, "").replace(",", "."))).toBeLessThanOrEqual(20);
    }
  });

  it("estado_pedido solo responde con el correo correcto y nunca da nombre ni dirección", async () => {
    const secrets = new Map([["[correo-1]", "marta@example.test"]]);
    const ok = await runTool("estado_pedido", { codigo: orderCode, correo: "[correo-1]" }, { secrets, client: client() });
    expect(ok).toMatchObject({ encontrado: true, codigo: orderCode, estado: "Recibido" });
    expect(JSON.stringify(ok)).not.toMatch(/Marta|Escondida|Teruel|marta@/);

    const wrong = await runTool("estado_pedido", { codigo: orderCode, correo: "otra@example.test" }, ctx());
    expect(wrong).toMatchObject({ encontrado: false });
    // una marca que no salió en el mensaje no sirve
    const unknown = await runTool("estado_pedido", { codigo: orderCode, correo: "[correo-7]" }, ctx());
    expect(unknown).toMatchObject({ encontrado: false });
  });
});

describe("modo guiado (sin clave de IA)", () => {
  it("contesta con enlaces y guarda la charla sin el correo", async () => {
    const who = client();
    const first = await ask({ message: "busco dados por menos de 30 €", client: who });
    expect(first.mode).toBe("guided");
    expect(first.reply).toMatch(/\/producto\//);

    const second = await ask({ conversationId: first.conversationId, message: `¿cómo va ${orderCode}? soy marta@example.test`, client: who });
    expect(second.conversationId).toBe(first.conversationId);
    expect(second.reply).toContain("Recibido");

    const db = await getDb();
    const stored = await db.select().from(assistantMessages).where(eq(assistantMessages.conversationId, first.conversationId));
    expect(stored.map((m) => m.role)).toEqual(["user", "tool", "assistant", "user", "tool", "assistant"]);
    expect(JSON.stringify(stored)).not.toContain("marta@example.test");
  });

  it("otra persona no puede seguir una conversación ajena", async () => {
    const mine = await ask({ message: "¿qué viene de camino?", client: "dueña" });
    const other = await ask({ conversationId: mine.conversationId, message: "hola", client: "otra" });
    expect(other.conversationId).not.toBe(mine.conversationId);
  });

  it("la API limita el tamaño y el ritmo", async () => {
    const post = (message: string, ip: string) =>
      POST(
        new Request("http://localhost:3000/api/asistente", {
          method: "POST",
          headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-forwarded-for": ip },
          body: JSON.stringify({ message }),
        }),
      );
    expect((await post("a".repeat(501), "10.9.0.1")).status).toBe(400);
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await post("busco figuras", "10.9.0.2")).status);
    expect(statuses.slice(0, 20).every((s) => s === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
  });
});
