import "server-only";
import { getDb } from "@/server/db";
import { outboundEmails } from "@/server/db/schema";
import { env } from "@/server/env";

type Email = {
  to: string;
  template: "order_confirmation" | "order_link" | "order_cancelled" | "reservation" | "newsletter_confirm";
  subject: string;
  text: string;
};

// Si hay clave de Resend se manda de verdad; si no, se queda registrado como "simulado".
// En la tabla solo se guarda a quién, qué plantilla y el asunto: nunca el cuerpo,
// que lleva enlaces de acceso.
export async function sendEmail(email: Email): Promise<"sent" | "simulated" | "failed"> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  let status: "sent" | "simulated" | "failed" = "simulated";
  let providerId: string | null = null;
  let error: string | null = null;

  if (RESEND_API_KEY && EMAIL_FROM) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: EMAIL_FROM, to: [email.to], subject: email.subject, text: email.text }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        status = "sent";
        providerId = ((await res.json()) as { id?: string }).id ?? null;
      } else {
        status = "failed";
        error = `HTTP ${res.status}`;
      }
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message.slice(0, 200) : "error desconocido";
    }
  }

  const db = await getDb();
  await db.insert(outboundEmails).values({
    toEmail: email.to,
    template: email.template,
    subject: email.subject,
    status,
    providerId,
    error,
  });
  return status;
}

export function emailIsSimulated(): boolean {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  return !(RESEND_API_KEY && EMAIL_FROM);
}
