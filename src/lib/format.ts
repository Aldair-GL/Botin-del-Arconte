const euros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

export function formatPrice(cents: number): string {
  return euros.format(cents / 100);
}

const shortDate = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });

// "2026-12-19" → "19 dic". Las fechas de llegada son fechas sin hora, por eso UTC.
export function formatShortDate(isoDate: string): string {
  return shortDate.format(new Date(`${isoDate}T00:00:00Z`)).replace(".", "");
}

const dateTime = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

// Para el historial de un pedido: "7 dic, 18:42" en hora peninsular.
export function formatDateTime(date: Date | string): string {
  return dateTime.format(new Date(date)).replace(".", "");
}
