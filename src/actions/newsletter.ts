"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DomainError, publicMessage } from "@/server/errors";
import { getCategoryTree } from "@/server/services/catalog";
import { confirmSubscription, subscribe, SUBSCRIBE_MESSAGE, unsubscribe } from "@/server/services/newsletter";
import { clientKey, consume } from "@/server/services/rate-limit";
import { newsletterSchema } from "@/server/validation/orders";

export type NewsletterState = { ok: boolean; message: string; email: string; at: number } | null;

export async function subscribeAction(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "");
  const parsed = newsletterSchema.safeParse({ email, interests: formData.getAll("interests").map(String) });
  if (!parsed.success) return { ok: false, message: "Ese correo no parece válido.", email, at: Date.now() };

  try {
    await consume("newsletter", clientKey(await headers()));
    const known = new Set((await getCategoryTree()).map((c) => c.slug));
    await subscribe(parsed.data.email, parsed.data.interests.filter((i) => known.has(i)));
  } catch (err) {
    return { ok: false, message: publicMessage(err), email, at: Date.now() };
  }
  return { ok: true, message: SUBSCRIBE_MESSAGE, email: "", at: Date.now() };
}

export async function confirmSubscriptionAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  try {
    await consume("newsletterLink", clientKey(await headers()));
    await confirmSubscription(token);
  } catch (err) {
    const code = err instanceof DomainError ? err.code : "error";
    redirect(`/boletin?error=${code}`);
  }
  redirect("/boletin?confirmado=1");
}

export async function unsubscribeAction(formData: FormData): Promise<void> {
  const signed = String(formData.get("token") ?? "");
  try {
    await consume("newsletterLink", clientKey(await headers()));
    await unsubscribe(signed);
  } catch (err) {
    const code = err instanceof DomainError ? err.code : "error";
    redirect(`/boletin?error=${code}`);
  }
  redirect("/boletin?baja=1");
}
