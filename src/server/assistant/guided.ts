import "server-only";
import type { ProductCard } from "./tools";

// Modo sin IA: se adivina la intención con cuatro reglas y se usan las mismas
// herramientas. Menos listo, pero no depende de nadie y no manda nada fuera.

type Run = (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;

const STOPWORDS = new Set(
  "algo alguna alguno algun busco buscando quiero quisiera tienes teneis tenéis hay para regalo regalar menos euros barato barata cosas cosa favor gracias hola sobre como cómo cuanto cuánto cuesta cuestan precio".split(" "),
);

export function budgetFrom(text: string): number | undefined {
  const m = /(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)/i.exec(text);
  return m ? Number(m[1].replace(",", ".")) : undefined;
}

// "busco dados metálicos por menos de 20 €" → "dados or metálicos"
export function searchTerms(text: string): string {
  return text
    .toLowerCase()
    .replace(/\d+([.,]\d+)?\s*(€|eur|euros?)/g, " ")
    .split(/[^\p{L}\p{N}-]+/u)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
    .slice(0, 6)
    .join(" or ");
}

function list(items: ProductCard[]): string {
  return items.map((p) => `• ${p.nombre} — desde ${p.desde}, ${p.disponibilidad}\n  ${p.enlace}`).join("\n");
}

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export async function guidedReply(text: string, run: Run): Promise<string> {
  const order = /\bBA-[A-Z0-9]{6}\b/i.exec(text)?.[0];
  const reservation = /\bRV-[A-Z0-9]{6}\b/i.exec(text)?.[0];
  const email = EMAIL.exec(text)?.[0]?.replace(/[.,;:)]+$/, "");

  if (order || reservation || /\b(mi pedido|mi reserva)\b/i.test(text)) {
    if (!(order || reservation) || !email) {
      return "Para mirar un pedido o una reserva escríbeme el código (BA-… o RV-…) y el correo con el que lo hiciste, en el mismo mensaje. También puedes usar la página «Seguir un pedido»: /pedido";
    }
    const r = order
      ? await run("estado_pedido", { codigo: order, correo: email })
      : await run("estado_reserva", { codigo: reservation, correo: email });
    if (r.error) return String(r.error);
    if (!r.encontrado) return String(r.motivo);
    return order
      ? `Pedido ${r.codigo}: ${r.estado} (hecho el ${r.fecha}, total ${r.total}).\n${(r.lineas as string[]).join("\n")}`
      : `Reserva ${r.codigo}: ${r.estado}. ${r.producto}, llega hacia el ${r.llega_hacia}.`;
  }

  if (/(camino|reserv|llega|pr[oó]xim|novedad)/i.test(text)) {
    const r = await run("reservas_disponibles", {});
    const items = (r.productos ?? []) as ProductCard[];
    return items.length
      ? `Esto viene de camino y se puede reservar sin pagar nada:\n${list(items)}`
      : "Ahora mismo no hay nada de camino que se pueda reservar.";
  }

  const budget = budgetFrom(text);
  if (/(recomi|regal|sorpr|sugier)/i.test(text)) {
    const r = await run("recomendar", budget ? { presupuesto_max_euros: budget } : {});
    const items = (r.productos ?? []) as ProductCard[];
    return items.length
      ? `Unas ideas${budget ? ` por menos de ${budget} €` : ""}:\n${list(items)}`
      : "Con ese presupuesto no encuentro nada en stock. Prueba a subirlo un poco.";
  }

  const terms = searchTerms(text);
  const r = await run("buscar_productos", {
    ...(terms ? { texto: terms } : {}),
    ...(budget ? { precio_max_euros: budget } : {}),
  });
  const items = (r.productos ?? []) as ProductCard[];
  if (items.length === 0) {
    return "No encuentro nada con eso. Prueba con otras palabras (por ejemplo «dados», «figura», «sobres») o mira el catálogo: /tienda";
  }
  return `Esto es lo que encuentro:\n${list(items)}`;
}

export const GUIDED_SUGGESTIONS = [
  "Un regalo por menos de 30 €",
  "¿Qué viene de camino?",
  "Busco dados",
  "¿Cómo va mi pedido?",
];
