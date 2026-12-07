import "server-only";
import { createHash } from "node:crypto";
import { hashPassword, verifyPassword } from "@/server/auth/passwords";
import { endAllSessions } from "@/server/auth/session";
import { env } from "@/server/env";
import { DomainError } from "@/server/errors";
import * as repo from "@/server/repositories/accounts";
import { hashToken, looksLikeToken, newAccessToken } from "@/server/security/tokens";
import { sendEmail } from "./email";
import { consume } from "./rate-limit";

const VERIFY_HOURS = 24;
const RESET_MINUTES = 60;

const site = () => env().NEXT_PUBLIC_SITE_URL;
// clave para el límite por correo: el correo no se guarda tal cual en rate_limits
const emailKey = (email: string) => "e:" + createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 32);

// --- alta, entrada ------------------------------------------------------------------

export async function register(input: { name: string; email: string; password: string }): Promise<string> {
  const id = await repo.insertCustomer({
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(input.password),
  });
  // Esto sí dice que el correo existe. Es lo normal en un registro y lo frena el límite por IP;
  // el login y la recuperación de contraseña, en cambio, no lo revelan.
  if (!id) throw new DomainError("conflict", "Ese correo ya tiene cuenta. Entra o recupera la contraseña.");
  await sendVerification(id, input.email, input.name);
  return id;
}

export async function authenticate(email: string, password: string): Promise<string> {
  await consume("loginEmail", emailKey(email));
  const customer = await repo.findCustomerByEmail(email);
  const ok = await verifyPassword(customer?.passwordHash ?? null, password);
  if (!customer || !ok) throw new DomainError("unauthorized", "Correo o contraseña incorrectos.");
  return customer.id;
}

// --- verificar el correo ------------------------------------------------------------------

export async function sendVerification(customerId: string, email: string, name: string): Promise<void> {
  const { token, hash } = newAccessToken();
  await repo.insertAccountToken(customerId, "verify_email", hash, new Date(Date.now() + VERIFY_HOURS * 3_600_000));
  await sendEmail({
    to: email,
    template: "account_verify",
    subject: "Confirma tu correo en El Botín del Arconte",
    text: [
      `Hola, ${name}:`,
      "",
      `Para confirmar tu correo entra aquí (vale ${VERIFY_HOURS} horas): ${site()}/cuenta/verificar/${token}`,
      "Al confirmarlo, los pedidos y reservas que hiciste sin cuenta con este correo pasan a tu historial.",
      "",
      "Si no has creado ninguna cuenta, ignora este mensaje.",
      "",
      "— El Botín del Arconte (tienda de demostración)",
    ].join("\n"),
  });
}

export async function isLiveLink(token: string, purpose: "verify_email" | "reset_password"): Promise<boolean> {
  if (!looksLikeToken(token)) return false;
  return (await repo.findLiveToken(hashToken(token), purpose)) !== null;
}

const deadLink = () => new DomainError("not_found", "El enlace ha caducado o ya se usó.");

export async function verifyEmail(token: string): Promise<{ orders: number; reservations: number }> {
  if (!looksLikeToken(token)) throw deadLink();
  const used = await repo.useToken(hashToken(token), "verify_email");
  if (!used) throw deadLink();
  return repo.markVerifiedAndLink(used.customerId);
}

// --- recuperar la contraseña ------------------------------------------------------------------

// Siempre "te hemos escrito": así no sirve para saber qué correos tienen cuenta.
export async function requestPasswordReset(email: string): Promise<void> {
  await consume("passwordReset", emailKey(email));
  const customer = await repo.findCustomerByEmail(email);
  if (!customer) return;

  const { token, hash } = newAccessToken();
  await repo.insertAccountToken(customer.id, "reset_password", hash, new Date(Date.now() + RESET_MINUTES * 60_000));
  await sendEmail({
    to: customer.email,
    template: "password_reset",
    subject: "Cambiar la contraseña de tu cuenta",
    text: [
      `Hola, ${customer.name}:`,
      "",
      `Para elegir una contraseña nueva entra aquí (vale ${RESET_MINUTES} minutos): ${site()}/cuenta/restablecer/${token}`,
      "",
      "Si no lo has pedido tú, ignora este mensaje: tu contraseña sigue igual.",
      "",
      "— El Botín del Arconte (tienda de demostración)",
    ].join("\n"),
  });
}

export async function resetPassword(token: string, password: string): Promise<void> {
  if (!looksLikeToken(token)) throw deadLink();
  const passwordHash = await hashPassword(password);
  const used = await repo.useToken(hashToken(token), "reset_password");
  if (!used) throw deadLink();
  await repo.setPasswordHash(used.customerId, passwordHash);
  // fuera todas las sesiones abiertas: si alguien se había colado, se queda fuera
  await endAllSessions(used.customerId);
}

// --- borrar la cuenta ------------------------------------------------------------------

export async function deleteAccount(customerId: string, password: string): Promise<void> {
  const customer = await repo.findCustomerById(customerId);
  if (!customer || !(await verifyPassword(customer.passwordHash, password))) {
    throw new DomainError("unauthorized", "La contraseña no es correcta.");
  }
  await repo.unsubscribeEmail(customer.email);
  await repo.deleteCustomer(customerId);
}
