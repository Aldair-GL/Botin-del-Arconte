import "server-only";
import { env, tokenSecret } from "@/server/env";
import { DomainError } from "@/server/errors";
import * as repo from "@/server/repositories/newsletter";
import { hashToken, looksLikeToken, newAccessToken, signId, verifySignedId } from "@/server/security/tokens";
import { sendEmail } from "./email";
import { confirmLinkExpired, subscribeStep } from "./newsletter-rules";

const UNSUBSCRIBE = "baja-boletin";

export const SUBSCRIBE_MESSAGE =
  "Si el correo es válido, te llegará un mensaje para confirmar. Hasta que no pulses el enlace no te escribimos nada más.";

// interests ya viene filtrado contra las categorías que existen
export async function subscribe(email: string, interests: string[]): Promise<void> {
  const now = new Date();
  const step = subscribeStep(await repo.findSubscriber(email), now);
  if (step === "nothing") return;

  const { token, hash } = newAccessToken();
  await repo.upsertPending(email, interests, hash, now);

  await sendEmail({
    to: email,
    template: "newsletter_confirm",
    subject: "Confirma que quieres el boletín del Arconte",
    text: [
      "Hola:",
      "",
      "Alguien (seguramente tú) ha apuntado este correo al boletín de El Botín del Arconte.",
      `Para confirmarlo, entra aquí en las próximas 48 horas: ${env().NEXT_PUBLIC_SITE_URL}/boletin/confirmar/${token}`,
      "",
      "Si no has sido tú, ignora este mensaje y no volverás a saber de nosotros.",
      "",
      "— El Botín del Arconte (tienda de demostración)",
    ].join("\n"),
  });
}

export type ConfirmLinkState = "valid" | "invalid";

// Solo mira, no cambia nada: la página de confirmación pide un clic (los antivirus del
// correo abren los enlaces solos y no queremos que confirmen por la persona).
export async function checkConfirmLink(token: string): Promise<ConfirmLinkState> {
  if (!looksLikeToken(token)) return "invalid";
  const sub = await repo.findPendingByTokenHash(hashToken(token));
  return sub && !confirmLinkExpired(sub.confirmSentAt, new Date()) ? "valid" : "invalid";
}

export async function confirmSubscription(token: string): Promise<void> {
  const invalid = new DomainError("not_found", "El enlace ha caducado o ya se usó. Apúntate otra vez y te mandamos uno nuevo.");
  if (!looksLikeToken(token)) throw invalid;

  const hash = hashToken(token);
  const now = new Date();
  const sub = await repo.findPendingByTokenHash(hash);
  if (!sub || confirmLinkExpired(sub.confirmSentAt, now)) throw invalid;

  const confirmed = await repo.markConfirmed(sub.id, hash, now);
  if (!confirmed) throw invalid;

  const link = unsubscribeUrl(confirmed.id);
  await sendEmail({
    to: confirmed.email,
    template: "newsletter_welcome",
    subject: "Ya estás en el boletín del Arconte",
    text: [
      "¡Bienvenida, bienvenido!",
      "",
      "Te escribiremos cuando llegue algo gordo o vuelva lo que se agotó. Poco y sin relleno.",
      "",
      `Darte de baja con un clic: ${link}`,
      "",
      "— El Botín del Arconte (tienda de demostración)",
    ].join("\n"),
    // RFC 8058: los clientes de correo muestran su propio botón de "darse de baja"
    headers: { "List-Unsubscribe": `<${link}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}

export function unsubscribeUrl(subscriberId: number): string {
  return `${env().NEXT_PUBLIC_SITE_URL}/boletin/baja/${signId(UNSUBSCRIBE, subscriberId, tokenSecret())}`;
}

// La baja no pide nada más que el enlace firmado. Repetirla no da error.
export async function unsubscribe(signed: string): Promise<void> {
  const id = verifySignedId(UNSUBSCRIBE, signed, tokenSecret());
  const sub = id === null ? null : await repo.findSubscriberById(id);
  if (!sub) throw new DomainError("not_found", "Ese enlace de baja no es válido.");
  if (sub.status !== "unsubscribed") await repo.markUnsubscribed(sub.id, new Date());
}

export function unsubscribeLinkLooksValid(signed: string): boolean {
  return verifySignedId(UNSUBSCRIBE, signed, tokenSecret()) !== null;
}
