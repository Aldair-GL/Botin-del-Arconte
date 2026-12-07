"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, getCurrentCustomer, safeNext, startSession } from "@/server/auth/session";
import { DomainError, publicMessage } from "@/server/errors";
import * as repo from "@/server/repositories/accounts";
import {
  authenticate,
  deleteAccount,
  register,
  requestPasswordReset,
  resetPassword,
  sendVerification,
  verifyEmail,
} from "@/server/services/accounts";
import { cancelOrderForCustomer } from "@/server/services/orders";
import { clientKey, consume } from "@/server/services/rate-limit";
import { addressSchema, forgotSchema, loginSchema, registerSchema, resetSchema } from "@/server/validation/accounts";
import { fieldErrors } from "@/server/validation/orders";
import { updateTag } from "next/cache";

export type FormState = {
  errors: Record<string, string>;
  message: string | null;
  values: Record<string, string>;
  ok?: boolean;
} | null;

const pick = (formData: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));

// la contraseña nunca vuelve al navegador, ni siquiera para rellenar el formulario otra vez
const withoutPassword = (values: Record<string, string>) => {
  const rest = { ...values };
  delete rest.password;
  return rest;
};

async function ipLimit(action: Parameters<typeof consume>[0]) {
  await consume(action, clientKey(await headers()));
}

async function requireCustomer() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/cuenta/entrar");
  return customer;
}

// --- registro, entrada, salida ------------------------------------------------------------------

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = pick(formData, ["name", "email", "password"]);
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: null, values: withoutPassword(values) };

  try {
    await ipLimit("register");
    const id = await register(parsed.data);
    await startSession(id);
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values: withoutPassword(values) };
  }
  redirect("/cuenta?nueva=1");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = pick(formData, ["email", "password"]);
  const next = safeNext(formData.get("next"));
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: null, values: withoutPassword(values) };

  try {
    await ipLimit("login");
    const id = await authenticate(parsed.data.email, parsed.data.password);
    await startSession(id);
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values: withoutPassword(values) };
  }
  redirect(next);
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/");
}

// --- verificación y contraseña ------------------------------------------------------------------

export async function verifyEmailAction(formData: FormData): Promise<void> {
  let linked = { orders: 0, reservations: 0 };
  try {
    await ipLimit("account");
    linked = await verifyEmail(String(formData.get("token") ?? ""));
  } catch (err) {
    redirect(`/cuenta?error=${err instanceof DomainError ? err.code : "error"}`);
  }
  redirect(`/cuenta?verificada=1&pedidos=${linked.orders}&reservas=${linked.reservations}`);
}

export async function resendVerificationAction(): Promise<void> {
  const customer = await requireCustomer();
  try {
    await ipLimit("passwordReset");
    if (!customer.emailVerified) await sendVerification(customer.id, customer.email, customer.name);
  } catch (err) {
    redirect(`/cuenta?error=${err instanceof DomainError ? err.code : "error"}`);
  }
  redirect("/cuenta?reenviado=1");
}

export async function forgotPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = pick(formData, ["email"]);
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: null, values };
  try {
    await ipLimit("passwordReset");
    await requestPasswordReset(parsed.data.email);
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values };
  }
  return {
    ok: true,
    errors: {},
    values: {},
    message: "Si hay una cuenta con ese correo, te acabamos de mandar un enlace para cambiar la contraseña. Caduca en una hora.",
  };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = pick(formData, ["token", "password"]);
  const parsed = resetSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: null, values: {} };
  try {
    await ipLimit("passwordReset");
    await resetPassword(parsed.data.token, parsed.data.password);
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values: {} };
  }
  redirect("/cuenta/entrar?cambiada=1");
}

// --- mi cuenta ------------------------------------------------------------------

export async function addAddressAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const customer = await requireCustomer();
  const values = pick(formData, ["label", "fullName", "line1", "line2", "city", "province", "postalCode"]);
  const parsed = addressSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Revisa los campos marcados.", values };
  try {
    await ipLimit("account");
    const ok = await repo.insertAddress(customer.id, parsed.data);
    if (!ok) return { errors: {}, message: `Como mucho ${repo.MAX_ADDRESSES} direcciones. Borra alguna antes.`, values };
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values };
  }
  redirect("/cuenta/direcciones");
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  await repo.deleteAddress(customer.id, Number(formData.get("id")));
  redirect("/cuenta/direcciones");
}

export async function defaultAddressAction(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  await repo.setDefaultAddress(customer.id, Number(formData.get("id")));
  redirect("/cuenta/direcciones");
}

export async function toggleWishAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/cuenta/entrar?next=${encodeURIComponent(`/producto/${slug}`)}`);
  await ipLimit("account");
  const productId = await repo.productIdBySlug(slug);
  if (productId) await repo.toggleWish(customer.id, productId);
  const back = safeNext(formData.get("back"), "/cuenta");
  redirect(back);
}

export async function newsletterPrefAction(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  if (formData.get("want") === "1") {
    if (!customer.emailVerified) redirect("/cuenta?error=unverified");
    await repo.subscribeVerified(customer.id, customer.email);
  } else {
    await repo.unsubscribeEmail(customer.email);
  }
  redirect("/cuenta?preferencias=1");
}

export async function cancelMyOrderAction(formData: FormData): Promise<void> {
  const customer = await requireCustomer();
  const code = String(formData.get("code") ?? "");
  try {
    await ipLimit("orderCancel");
    await cancelOrderForCustomer(customer.id, code);
    updateTag("catalogo");
  } catch (err) {
    redirect(`/cuenta/pedidos/${encodeURIComponent(code)}?error=${err instanceof DomainError ? err.code : "error"}`);
  }
  redirect(`/cuenta/pedidos/${encodeURIComponent(code)}?cancelado=1`);
}

export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const customer = await requireCustomer();
  try {
    await ipLimit("login");
    await deleteAccount(customer.id, String(formData.get("password") ?? ""));
    await endSession();
  } catch (err) {
    return { errors: {}, message: publicMessage(err), values: {} };
  }
  redirect("/?cuenta_borrada=1");
}
