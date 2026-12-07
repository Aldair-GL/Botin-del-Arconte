// Reglas del boletín que no tocan la base de datos.

export type SubscriberState = { status: "pending" | "confirmed" | "unsubscribed"; confirmSentAt: Date | null } | null;

export const CONFIRM_LINK_HOURS = 48;
// entre dos correos de confirmación a la misma dirección (que nadie use el formulario para bombardear a otro)
export const RESEND_COOLDOWN_MINUTES = 5;

// Qué hacer cuando alguien se apunta. La respuesta al usuario es siempre la misma,
// así el formulario no sirve para averiguar quién está suscrito.
export function subscribeStep(existing: SubscriberState, now: Date): "create" | "send_again" | "nothing" {
  if (!existing) return "create";
  if (existing.status === "confirmed") return "nothing";
  if (existing.status === "pending" && existing.confirmSentAt) {
    const minutes = (now.getTime() - existing.confirmSentAt.getTime()) / 60_000;
    if (minutes < RESEND_COOLDOWN_MINUTES) return "nothing";
  }
  return "send_again";
}

export function confirmLinkExpired(sentAt: Date | null, now: Date): boolean {
  if (!sentAt) return true;
  return now.getTime() - sentAt.getTime() > CONFIRM_LINK_HOURS * 3_600_000;
}
