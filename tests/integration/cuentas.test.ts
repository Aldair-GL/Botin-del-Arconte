import { eq, gt } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/server/db";
import { sessions } from "@/server/db/schema/customers";
import { orders } from "@/server/db/schema/sales";
import * as accounts from "@/server/repositories/accounts";
import { authenticate, register, requestPasswordReset, resetPassword, verifyEmail } from "@/server/services/accounts";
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
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const sent: { to: string; template: string; text: string }[] = [];
vi.mock("@/server/services/email", () => ({
  sendEmail: async (e: (typeof sent)[number]) => {
    sent.push(e);
    return "simulated";
  },
  emailIsSimulated: () => true,
}));

process.env.DATABASE_URL = "pglite:memory";

const tokenFrom = (path: string) => {
  const mail = [...sent].reverse().find((m) => m.text.includes(path))!;
  return new RegExp(`${path}/([A-Za-z0-9_-]{43})`).exec(mail.text)![1];
};

const address = {
  fullName: "Bea Cuenta",
  line1: "Calle Inventada 1",
  line2: null,
  city: "Bilbao",
  province: "Bizkaia",
  postalCode: "48001",
};

beforeAll(async () => {
  const db = await getDb();
  await migrateDb(db, "pglite");
  await seedDb(db);
}, 60_000);

describe("cuentas", () => {
  it("al confirmar el correo se traen los pedidos hechos como invitada", async () => {
    const db = await getDb();
    const [{ id: variantId }] = await db
      .select({ id: variantAvailability.variantId })
      .from(variantAvailability)
      .where(gt(variantAvailability.onHand, 0))
      .limit(1);

    // pedido sin cuenta, con mayúsculas en el correo a propósito
    const cartId = await addToCart(null, variantId, 1);
    const guest = await placeOrder(cartId, { ...address, email: "Bea@Example.test", simulation: true } as never);

    const id = await register({ name: "Bea", email: "bea@example.test", password: "una frase bastante larga" });
    expect(await accounts.listOrders(id)).toHaveLength(0); // sin confirmar, nada

    const linked = await verifyEmail(tokenFrom("/cuenta/verificar"));
    expect(linked.orders).toBe(1);
    const mine = await accounts.listOrders(id);
    expect(mine.map((o) => o.code)).toEqual([guest.code]);

    // el enlace de verificación no sirve dos veces
    await expect(verifyEmail(tokenFrom("/cuenta/verificar"))).rejects.toThrow();
  });

  it("no deja registrar dos veces el mismo correo", async () => {
    await expect(register({ name: "Otra", email: "BEA@example.test", password: "otra frase muy larga" })).rejects.toThrow(
      /ya tiene cuenta/,
    );
  });

  it("login: mismo error para correo desconocido y contraseña mala", async () => {
    const a = await authenticate("nadie@example.test", "lo que sea aquí").catch((e: Error) => e.message);
    const b = await authenticate("bea@example.test", "contraseña equivocada").catch((e: Error) => e.message);
    expect(a).toBe(b);
    expect(typeof (await authenticate("bea@example.test", "una frase bastante larga"))).toBe("string");
  });

  it("cambiar la contraseña cierra todas las sesiones y el enlace es de un uso", async () => {
    const db = await getDb();
    const bea = (await accounts.findCustomerByEmail("bea@example.test"))!;
    await db.insert(sessions).values({ tokenHash: "x".repeat(64), customerId: bea.id, expiresAt: new Date(Date.now() + 1e9) });

    const before = sent.length;
    await requestPasswordReset("desconocida@example.test");
    expect(sent.length).toBe(before); // a quien no existe no se le escribe (y la respuesta es la misma)

    await requestPasswordReset("bea@example.test");
    const token = tokenFrom("/cuenta/restablecer");
    await resetPassword(token, "la frase nueva y larga");
    await expect(resetPassword(token, "otra vez lo mismo")).rejects.toThrow();

    expect(await db.select().from(sessions).where(eq(sessions.customerId, bea.id))).toHaveLength(0);
    await expect(authenticate("bea@example.test", "una frase bastante larga")).rejects.toThrow();
    expect(typeof (await authenticate("bea@example.test", "la frase nueva y larga"))).toBe("string");
  });

  it("direcciones: la primera es la principal y al borrarla pasa a la siguiente", async () => {
    const bea = (await accounts.findCustomerByEmail("bea@example.test"))!;
    await accounts.insertAddress(bea.id, { ...address, label: "Casa" });
    await accounts.insertAddress(bea.id, { ...address, label: "Trabajo" });
    let list = await accounts.listAddresses(bea.id);
    expect(list.map((a) => [a.label, a.isDefault])).toEqual([
      ["Casa", true],
      ["Trabajo", false],
    ]);

    await accounts.setDefaultAddress(bea.id, list[1].id);
    expect((await accounts.findDefaultAddress(bea.id))?.label).toBe("Trabajo");

    await accounts.deleteAddress(bea.id, list[1].id);
    list = await accounts.listAddresses(bea.id);
    expect(list.map((a) => [a.label, a.isDefault])).toEqual([["Casa", true]]);
  });

  it("nadie toca las direcciones ni los pedidos de otra cuenta", async () => {
    const bea = (await accounts.findCustomerByEmail("bea@example.test"))!;
    const otra = await register({ name: "Otra", email: "otra@example.test", password: "otra frase muy larga" });
    const [casa] = await accounts.listAddresses(bea.id);
    await accounts.deleteAddress(otra, casa.id);
    expect(await accounts.listAddresses(bea.id)).toHaveLength(1);

    const db = await getDb();
    const [order] = await db.select({ code: orders.code }).from(orders).where(eq(orders.customerId, bea.id));
    const { getCustomerOrder } = await import("@/server/services/orders");
    expect(await getCustomerOrder(otra, order.code)).toBeNull();
  });

  it("lista de deseos: el botón pone y quita", async () => {
    const bea = (await accounts.findCustomerByEmail("bea@example.test"))!;
    const productId = (await accounts.productIdBySlug("archivista-de-la-ultima-pagina"))!;
    expect(await accounts.toggleWish(bea.id, productId)).toBe(true);
    expect(await accounts.isWished(bea.id, productId)).toBe(true);
    expect((await accounts.listWishes(bea.id))[0].name).toBe("Archivista de la Última Página");
    expect(await accounts.toggleWish(bea.id, productId)).toBe(false);
    expect(await accounts.listWishes(bea.id)).toHaveLength(0);
  });
});
