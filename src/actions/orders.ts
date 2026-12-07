"use server";

import { updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/server/auth/session";
import { DomainError, publicMessage } from "@/server/errors";
import { CART_COOKIE } from "@/server/http/cart-cookie";
import { parseCartId } from "@/server/services/cart";
import { cancelOrderByToken, getOrderByCodeAndEmail, placeOrder, resendOrderLink } from "@/server/services/orders";
import { clientKey, consume } from "@/server/services/rate-limit";
import { checkoutSchema, fieldErrors, orderLookupSchema } from "@/server/validation/orders";

export type CheckoutState = {
  errors: Record<string, string>;
  message: string | null;
  values: Record<string, string>;
} | null;

export async function checkoutAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const values = Object.fromEntries(
    ["fullName", "email", "line1", "line2", "city", "province", "postalCode"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  const parsed = checkoutSchema.safeParse({ ...values, simulation: formData.get("simulation") ?? undefined });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Revisa los campos marcados.", values };

  const cartId = parseCartId((await cookies()).get(CART_COOKIE)?.value);
  if (!cartId) return { errors: {}, message: "Tu carrito está vacío.", values };

  let token: string;
  try {
    await consume("checkout", clientKey(await headers()));
    ({ token } = await placeOrder(cartId, parsed.data, (await getCurrentCustomer())?.id ?? null));
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values };
  }

  // el stock ha cambiado: fuera de la caché ya
  updateTag("catalogo");
  redirect(`/pedido/${token}?nuevo=1`);
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  try {
    await consume("orderCancel", clientKey(await headers()));
    await cancelOrderByToken(token);
    updateTag("catalogo");
  } catch (err) {
    // en la URL va un código, no el texto: así nadie puede colar mensajes con un enlace
    const code = err instanceof DomainError ? err.code : "error";
    redirect(`/pedido/${encodeURIComponent(token)}?error=${code}`);
  }
  redirect(`/pedido/${encodeURIComponent(token)}?cancelado=1`);
}

export type LookupState =
  | { kind: "error"; message: string; values: { code: string; email: string } }
  | { kind: "found"; order: NonNullable<Awaited<ReturnType<typeof getOrderByCodeAndEmail>>> }
  | null;

export async function lookupOrderAction(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const values = { code: String(formData.get("code") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = orderLookupSchema.safeParse(values);
  if (!parsed.success) return { kind: "error", message: Object.values(fieldErrors(parsed.error))[0], values };

  try {
    await consume("orderLookup", clientKey(await headers()));
    const order = await getOrderByCodeAndEmail(parsed.data.code, parsed.data.email);
    if (!order) {
      return { kind: "error", message: "No encontramos ningún pedido con ese código y ese correo.", values };
    }
    await resendOrderLink(order.code, parsed.data.email);
    return { kind: "found", order };
  } catch (err) {
    return { kind: "error", message: publicMessage(err), values };
  }
}
