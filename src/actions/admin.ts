"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { parseEurosToCents } from "@/lib/format";
import { checkAdminCredentials, endAdminSession, requireAdmin, startAdminSession } from "@/server/auth/admin";
import { DomainError, publicMessage } from "@/server/errors";
import * as adminRepo from "@/server/repositories/admin";
import {
  adminSetOrderStatus,
  adminSetPrice,
  adminSetReservationStatus,
  adminSetStock,
  receiveShipment,
} from "@/server/services/admin";
import type { OrderStatus } from "@/server/services/order-status";
import { clientKey, consume } from "@/server/services/rate-limit";
import type { ReservationStatus } from "@/server/services/reservation-rules";

export type AdminLoginState = { message: string } | null;

// Vuelta tras una acción: solo a páginas del panel.
function back(formData: FormData): string {
  const value = String(formData.get("back") ?? "/admin");
  return /^\/admin(\/[\w\-/]*)?(\?[\w\-=&%.]*)?$/.test(value) ? value : "/admin";
}

function withParam(url: string, param: string): string {
  const [path, query = ""] = url.split("?");
  const params = new URLSearchParams(query);
  params.delete("ok");
  params.delete("error");
  const [k, v] = param.split("=");
  params.set(k, v);
  return `${path}?${params}`;
}

// Ejecuta la acción ya con el admin comprobado y vuelve con ?ok o ?error (un código, nunca texto).
async function run(formData: FormData, okCode: string, fn: () => Promise<unknown>, touchesCatalog = false) {
  await requireAdmin();
  const to = back(formData);
  try {
    await fn();
    if (touchesCatalog) updateTag("catalogo");
  } catch (err) {
    if (!(err instanceof DomainError)) console.error(err);
    redirect(withParam(to, `error=${err instanceof DomainError ? err.code : "error"}`));
  }
  redirect(withParam(to, `ok=${okCode}`));
}

const int = (formData: FormData, key: string) => Number.parseInt(String(formData.get(key) ?? ""), 10);

// --- acceso ------------------------------------------------------------------

export async function adminLoginAction(_prev: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  try {
    await consume("adminLogin", clientKey(await headers()));
    await checkAdminCredentials(String(formData.get("email") ?? ""), String(formData.get("password") ?? ""));
    await startAdminSession();
  } catch (err) {
    return { message: publicMessage(err) };
  }
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin/entrar");
}

// --- pedidos y reservas ------------------------------------------------------------------

export async function orderStatusAction(formData: FormData): Promise<void> {
  const note = String(formData.get("note") ?? "").trim().slice(0, 200) || null;
  await run(
    formData,
    "estado",
    () => adminSetOrderStatus(String(formData.get("code")), String(formData.get("to")) as OrderStatus, note),
    true,
  );
}

export async function reservationStatusAction(formData: FormData): Promise<void> {
  await run(
    formData,
    "estado",
    () => adminSetReservationStatus(String(formData.get("code")), String(formData.get("to")) as ReservationStatus),
    true,
  );
}

// --- stock y productos ------------------------------------------------------------------

export async function setStockAction(formData: FormData): Promise<void> {
  await run(formData, "stock", () => adminSetStock(int(formData, "variantId"), int(formData, "locationId"), int(formData, "quantity")), true);
}

export async function receiveShipmentAction(formData: FormData): Promise<void> {
  await run(formData, "recibido", () => receiveShipment(int(formData, "shipmentId")), true);
}

export async function productStatusAction(formData: FormData): Promise<void> {
  const status = String(formData.get("status"));
  await run(
    formData,
    "estado",
    async () => {
      if (!["active", "draft", "retired"].includes(status)) throw new DomainError("invalid", "Estado no válido.");
      await adminRepo.setProductStatus(int(formData, "productId"), status as "active" | "draft" | "retired");
    },
    true,
  );
}

export async function priceAction(formData: FormData): Promise<void> {
  await run(
    formData,
    "precio",
    async () => {
      const price = parseEurosToCents(String(formData.get("price") ?? ""));
      const before = String(formData.get("compareAt") ?? "").trim();
      const compareAt = before ? parseEurosToCents(before) : null;
      if (price === null || (before && compareAt === null)) throw new DomainError("invalid", "Importe no válido.");
      await adminSetPrice(int(formData, "variantId"), price, compareAt);
    },
    true,
  );
}
