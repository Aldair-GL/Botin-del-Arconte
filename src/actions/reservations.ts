"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/server/auth/session";
import { DomainError, publicMessage } from "@/server/errors";
import { clientKey, consume } from "@/server/services/rate-limit";
import { cancelReservationByToken, placeReservation } from "@/server/services/reservations";
import { fieldErrors, reservationSchema } from "@/server/validation/orders";

export type ReserveState = {
  errors: Record<string, string>;
  message: string | null;
  values: Record<string, string>;
} | null;

export async function reserveAction(_prev: ReserveState, formData: FormData): Promise<ReserveState> {
  const values = Object.fromEntries(
    ["variantId", "quantity", "fullName", "email"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  const parsed = reservationSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: null, values };

  let token: string;
  try {
    await consume("reservation", clientKey(await headers()));
    ({ token } = await placeReservation(parsed.data, (await getCurrentCustomer())?.id ?? null));
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values };
  }

  // lo reservable ha bajado: la ficha y el listado tienen que enterarse
  updateTag("catalogo");
  redirect(`/reserva/${token}?nueva=1`);
}

export async function cancelReservationAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  try {
    await consume("reservationCancel", clientKey(await headers()));
    await cancelReservationByToken(token);
    updateTag("catalogo");
  } catch (err) {
    const code = err instanceof DomainError ? err.code : "error";
    redirect(`/reserva/${encodeURIComponent(token)}?error=${code}`);
  }
  redirect(`/reserva/${encodeURIComponent(token)}?cancelada=1`);
}
