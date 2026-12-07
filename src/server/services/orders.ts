import "server-only";
import { getDb } from "@/server/db";
import { env } from "@/server/env";
import { DomainError } from "@/server/errors";
import * as repo from "@/server/repositories/orders";
import { hashToken, looksLikeToken, newAccessToken, newPublicCode } from "@/server/security/tokens";
import type { CheckoutInput } from "@/server/validation/orders";
import { formatPrice } from "@/lib/format";
import { sendEmail } from "./email";
import { customerCanCancel, type OrderStatus } from "./order-status";
import { computeTotals } from "./pricing";
import { allocateStock } from "./stock-allocation";

export type PlacedOrder = { code: string; token: string; totalCents: number };

export async function placeOrder(cartId: string, input: CheckoutInput, customerId: string | null = null): Promise<PlacedOrder> {
  const db = await getDb();
  const { token, hash } = newAccessToken();

  const placed = await db.transaction(async (tx) => {
    const lines = await repo.lockCartLines(tx, cartId);
    if (lines.length === 0) throw new DomainError("empty_cart", "Tu carrito está vacío.");

    const gone = lines.find((l) => !l.variantActive || l.productStatus !== "active");
    if (gone) throw new DomainError("out_of_stock", `«${gone.productName}» ya no está a la venta. Quítalo del carrito.`);

    const slots = await repo.lockStock(
      tx,
      lines.map((l) => l.variantId),
    );

    // primero se comprueba todo y luego se descuenta: o sale el pedido entero o nada
    const plan = lines.map((line) => {
      const allocation = allocateStock(
        slots.filter((s) => s.variantId === line.variantId).map((s) => ({ ...s, kind: s.kind as "store" | "warehouse" })),
        line.quantity,
      );
      if (!allocation) {
        throw new DomainError(
          "out_of_stock",
          `Mientras decidías se han llevado unidades de «${line.productName}». Revisa el carrito.`,
        );
      }
      return { line, allocation };
    });

    for (const { line, allocation } of plan) {
      for (const a of allocation) await repo.takeStock(tx, line.variantId, a.locationId, a.take);
    }

    const totals = computeTotals(lines);

    // el código es corto y legible, así que puede repetirse: se reintenta
    let orderId: number | null = null;
    let code = "";
    for (let attempt = 0; attempt < 5 && orderId === null; attempt++) {
      code = newPublicCode("BA");
      orderId = await repo.insertOrder(tx, {
        code,
        accessTokenHash: hash,
        customerId,
        email: input.email,
        fullName: input.fullName,
        line1: input.line1,
        line2: input.line2,
        city: input.city,
        province: input.province,
        postalCode: input.postalCode,
        subtotalCents: totals.subtotalCents,
        shippingCents: totals.shippingCents,
        totalCents: totals.totalCents,
      });
    }
    if (orderId === null) throw new Error("No se pudo generar un código de pedido libre");

    await repo.insertOrderItems(
      tx,
      lines.map((l) => ({
        orderId: orderId!,
        variantId: l.variantId,
        productName: l.productName,
        variantLabel: l.variantLabel,
        sku: l.sku,
        unitPriceCents: l.unitPriceCents,
        quantity: l.quantity,
      })),
    );
    await repo.insertOrderEvent(tx, { orderId, fromStatus: null, toStatus: "pending", actor: "customer" });
    await repo.emptyCart(tx, cartId);

    return { code, totalCents: totals.totalCents };
  });

  // el correo va fuera de la transacción: si falla, el pedido sigue hecho
  const link = `${env().NEXT_PUBLIC_SITE_URL}/pedido/${token}`;
  await sendEmail({
    to: input.email,
    template: "order_confirmation",
    subject: `Pedido ${placed.code} recibido (simulado)`,
    text: [
      `Hola, ${input.fullName}:`,
      "",
      `Hemos recibido tu pedido ${placed.code} por ${formatPrice(placed.totalCents)}.`,
      "Recuerda que es una tienda de demostración: no se cobra ni se envía nada.",
      "",
      `Puedes ver cómo va o cancelarlo aquí: ${link}`,
      "",
      "— El Botín del Arconte",
    ].join("\n"),
  });

  return { ...placed, token };
}

export async function getOrderByToken(token: string) {
  if (!looksLikeToken(token)) return null;
  const order = await repo.findOrderByTokenHash(hashToken(token));
  return order ? present(order, true) : null;
}

// Consulta con código + correo: se ve el estado, pero no la dirección ni se puede cancelar.
export async function getOrderByCodeAndEmail(code: string, email: string) {
  const order = await repo.findOrderByCodeAndEmail(code, email);
  return order ? present(order, false) : null;
}

type RawOrder = NonNullable<Awaited<ReturnType<typeof repo.findOrderByTokenHash>>>;

function present(order: RawOrder, withAccess: boolean) {
  return {
    code: order.code,
    status: order.status as OrderStatus,
    createdAt: order.createdAt,
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    items: order.items,
    events: order.events.map((e) => ({ status: e.toStatus as OrderStatus, actor: e.actor, note: e.note, at: e.createdAt })),
    canCancel: withAccess && customerCanCancel(order.status as OrderStatus),
    shipping: withAccess
      ? {
          fullName: order.fullName,
          address: [order.line1, order.line2].filter(Boolean).join(", "),
          city: `${order.postalCode} ${order.city} (${order.province})`,
          email: order.email,
        }
      : null,
  };
}

export type OrderView = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;

export async function cancelOrderByToken(token: string): Promise<{ code: string }> {
  if (!looksLikeToken(token)) throw new DomainError("not_found", "No encontramos ese pedido.");
  const db = await getDb();
  return db.transaction(async (tx) => cancelLocked(tx, await repo.findOrderForUpdate(tx, hashToken(token))));
}

// Desde "Mis pedidos", con la sesión en lugar del enlace.
export async function cancelOrderForCustomer(customerId: string, code: string): Promise<{ code: string }> {
  const db = await getDb();
  return db.transaction(async (tx) => cancelLocked(tx, await repo.findOrderForUpdateByCustomer(tx, code, customerId)));
}

export async function getCustomerOrder(customerId: string, code: string) {
  const order = await repo.findOrderByCodeForCustomer(code, customerId);
  return order ? present(order, true) : null;
}

export async function getOrderForAdmin(code: string) {
  const order = await repo.findOrderByCode(code);
  return order ? present(order, true) : null;
}

type LockedOrder = Awaited<ReturnType<typeof repo.findOrderForUpdate>>;

async function cancelLocked(tx: repo.Tx, order: LockedOrder): Promise<{ code: string }> {
  if (!order) throw new DomainError("not_found", "No encontramos ese pedido.");
  if (!customerCanCancel(order.status as OrderStatus)) {
    throw new DomainError("not_allowed", "Este pedido ya ha salido del desván y no se puede cancelar.");
  }

  await returnOrderStock(tx, order.id);
  await repo.setOrderStatus(tx, order.id, "cancelled");
  await repo.insertOrderEvent(tx, {
    orderId: order.id,
    fromStatus: order.status,
    toStatus: "cancelled",
    actor: "customer",
    note: "Cancelado por el cliente",
  });
  return { code: order.code };
}

export async function resendOrderLink(code: string, email: string): Promise<void> {
  // no se puede recuperar el token (solo guardamos su hash), así que se avisa sin enlace
  await sendEmail({
    to: email,
    template: "order_link",
    subject: `Tu pedido ${code}`,
    text: `Alguien (seguramente tú) ha consultado el pedido ${code}. El enlace para gestionarlo está en el correo de confirmación.`,
  });
}

// Las unidades de un pedido cancelado vuelven al mostrador de la tienda.
export async function returnOrderStock(tx: repo.Tx, orderId: number): Promise<void> {
  const storeId = await repo.mainStoreId(tx);
  const items = await repo.findOrderItemsForRestock(tx, orderId);
  for (const item of items) await repo.returnStock(tx, item.variantId, storeId, item.quantity);
}
