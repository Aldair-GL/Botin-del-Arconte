import "server-only";
import { getDb } from "@/server/db";
import { env } from "@/server/env";
import { DomainError } from "@/server/errors";
import * as orderRepo from "@/server/repositories/orders";
import * as repo from "@/server/repositories/reservations";
import { hashToken, looksLikeToken, newAccessToken, newPublicCode } from "@/server/security/tokens";
import type { ReservationInput } from "@/server/validation/orders";
import { formatShortDate } from "@/lib/format";
import { sendEmail } from "./email";
import { customerCanCancelReservation, pickArrival, type ReservationStatus } from "./reservation-rules";

export type PlacedReservation = { code: string; token: string; expectedOn: string };

export async function placeReservation(input: ReservationInput, customerId: string | null = null): Promise<PlacedReservation> {
  const db = await getDb();
  const { token, hash } = newAccessToken();

  const placed = await db.transaction(async (tx) => {
    const variant = await repo.lockVariant(tx, input.variantId);
    if (!variant || !variant.active || variant.productStatus !== "active") {
      throw new DomainError("not_found", "Ese producto no existe o ya no está a la venta.");
    }

    // si hay unidades en tienda no tiene sentido reservar: se compra y ya
    if ((await repo.unitsOnHand(tx, variant.id)) > 0) {
      throw new DomainError("not_allowed", "Hay unidades en la tienda: puedes comprarlo directamente.");
    }

    const [batches, reserved] = await Promise.all([repo.incomingBatches(tx, variant.id), repo.unitsReserved(tx, variant.id)]);
    const arrival = pickArrival(batches, reserved, input.quantity);
    if (!arrival) {
      const left = batches.reduce((s, b) => s + b.quantity, 0) - reserved;
      throw new DomainError(
        "out_of_stock",
        left > 0 ? `Solo quedan ${left} por reservar.` : "Ya está todo lo que viene de camino reservado.",
      );
    }

    let id: number | null = null;
    let code = "";
    for (let attempt = 0; attempt < 5 && id === null; attempt++) {
      code = newPublicCode("RV");
      id = await repo.insertReservation(tx, {
        code,
        accessTokenHash: hash,
        variantId: variant.id,
        originLocationId: arrival.fromLocationId,
        customerId,
        email: input.email,
        fullName: input.fullName,
        quantity: input.quantity,
        expectedOn: arrival.expectedOn,
      });
    }
    if (id === null) throw new Error("No se pudo generar un código de reserva libre");

    await repo.insertReservationEvent(tx, { reservationId: id, toStatus: "active", actor: "customer", note: "Reserva hecha" });
    return { code, expectedOn: arrival.expectedOn, productName: variant.productName };
  });

  const link = `${env().NEXT_PUBLIC_SITE_URL}/reserva/${token}`;
  await sendEmail({
    to: input.email,
    template: "reservation",
    subject: `Reserva ${placed.code}: ${placed.productName}`,
    text: [
      `Hola, ${input.fullName}:`,
      "",
      `Te apartamos ${input.quantity} × ${placed.productName}. Debería llegar hacia el ${formatShortDate(placed.expectedOn)}.`,
      "Te avisaremos cuando esté en el mostrador. Recuerda que es una tienda de demostración.",
      "",
      `Ver o cancelar la reserva: ${link}`,
      "",
      "— El Botín del Arconte",
    ].join("\n"),
  });

  return { code: placed.code, token, expectedOn: placed.expectedOn };
}

export async function getReservationByToken(token: string) {
  if (!looksLikeToken(token)) return null;
  const r = await repo.findReservationByTokenHash(hashToken(token));
  if (!r) return null;
  const status = r.status as ReservationStatus;
  return {
    code: r.code,
    status,
    quantity: r.quantity,
    expectedOn: r.expectedOn,
    createdAt: r.createdAt,
    fullName: r.fullName,
    email: r.email,
    product: { name: r.productName, slug: r.productSlug, variantLabel: r.variantLabel, priceCents: r.priceCents },
    origin: { name: r.originName, kind: r.originKind },
    events: r.events.map((e) => ({ status: e.toStatus as ReservationStatus, note: e.note, at: e.createdAt })),
    canCancel: customerCanCancelReservation(status),
  };
}

export type ReservationView = NonNullable<Awaited<ReturnType<typeof getReservationByToken>>>;

export async function cancelReservationByToken(token: string): Promise<{ code: string }> {
  if (!looksLikeToken(token)) throw new DomainError("not_found", "No encontramos esa reserva.");
  const db = await getDb();

  return db.transaction(async (tx) => {
    const r = await repo.findReservationForUpdate(tx, hashToken(token));
    if (!r) throw new DomainError("not_found", "No encontramos esa reserva.");
    if (!customerCanCancelReservation(r.status as ReservationStatus)) {
      throw new DomainError("not_allowed", "Esta reserva ya está cerrada.");
    }
    await releaseHeldUnits(tx, r);
    await repo.setReservationStatus(tx, r.id, "cancelled");
    await repo.insertReservationEvent(tx, {
      reservationId: r.id,
      fromStatus: r.status,
      toStatus: "cancelled",
      actor: "customer",
      note: "Cancelada por el cliente",
    });
    return { code: r.code };
  });
}

// Una reserva "lista" tiene sus unidades apartadas fuera del stock (se apartaron al recibir
// el envío). Si se cancela o caduca, vuelven al mostrador. Una activa no tiene nada que devolver:
// simplemente deja de contar en la vista de disponibilidad.
export async function releaseHeldUnits(
  tx: orderRepo.Tx,
  r: { status: string; variantId: number; quantity: number },
): Promise<void> {
  if (r.status !== "ready") return;
  const storeId = await orderRepo.mainStoreId(tx);
  await orderRepo.returnStock(tx, r.variantId, storeId, r.quantity);
}
