import "server-only";
import { createHash } from "node:crypto";
import { and, asc, desc, eq, gt, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { formatDateTime, formatPrice, formatShortDate } from "@/lib/format";
import { vCatalogo, vEstadoPedido, vEstadoReserva, vPedidoLineas, vStock } from "@/server/db/schema";
import { DomainError } from "@/server/errors";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/server/services/order-status";
import { consume } from "@/server/services/rate-limit";
import { RESERVATION_STATUS_LABEL, type ReservationStatus } from "@/server/services/reservation-rules";
import { readOnly } from "./readonly-db";
import type { Secrets } from "./redact";

// Herramientas del asistente. Todas son de solo lectura, validan sus parámetros con Zod
// y devuelven poco: como mucho 6 productos y sin texto largo.

export type ToolContext = { secrets: Secrets; client: string };

const RAREZA: Record<string, string> = { common: "común", rare: "rara", epic: "épica" };
const MAX_ITEMS = 6;

const likePattern = (s: string) => `%${s.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

function availability(onHand: number, reservable: number, nextArrival: string | null): string {
  if (onHand > 2) return "en stock";
  if (onHand > 0) return `quedan ${onHand}`;
  if (reservable > 0 && nextArrival) return `agotado, se puede reservar (llega hacia el ${formatShortDate(nextArrival)})`;
  return "agotado";
}

const card = {
  nombre: vCatalogo.name,
  slug: vCatalogo.slug,
  seccion: vCatalogo.categoryName,
  universo: vCatalogo.universeName,
  rareza: vCatalogo.rarity,
  fromCents: vCatalogo.fromCents,
  onHand: vCatalogo.onHand,
  reservable: vCatalogo.reservable,
  nextArrival: vCatalogo.nextArrival,
};

type CardRow = { nombre: string; slug: string; seccion: string; universo: string | null; rareza: string; fromCents: number; onHand: number; reservable: number; nextArrival: string | null };

function toCard(r: CardRow) {
  return {
    nombre: r.nombre,
    enlace: `/producto/${r.slug}`,
    seccion: r.seccion,
    universo: r.universo,
    rareza: RAREZA[r.rareza] ?? r.rareza,
    desde: formatPrice(r.fromCents),
    disponibilidad: availability(r.onHand, r.reservable, r.nextArrival),
  };
}

export type ProductCard = ReturnType<typeof toCard>;

const sectionOrName = (value: string): SQL =>
  sql`(${vCatalogo.sectionSlug} = ${value.toLowerCase()} or ${vCatalogo.categorySlug} = ${value.toLowerCase()} or lower(${vCatalogo.categoryName}) like ${likePattern(value)})`;

const euros = z.number().positive().max(10_000);
const shortText = (max: number) => z.string().trim().min(1).max(max);

const emailHash = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

// En modo IA el correo llega como marca ([correo-1]) y se traduce aquí. En modo guiado no
// hay proveedor externo y llega tal cual.
function resolveEmail(value: string, ctx: ToolContext): string | null {
  if (/^\[correo-\d+\]$/.test(value)) return ctx.secrets.get(value) ?? null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value.toLowerCase() : null;
}

const NO_EMAIL = {
  encontrado: false,
  motivo: "Falta el correo. Pide a la persona el código y el correo con el que lo hizo, los dos en el mismo mensaje.",
};

// --- definiciones ------------------------------------------------------------------

const buscarSchema = z.strictObject({
  texto: shortText(80).optional().describe("Lo que busca la persona, con sus palabras: «dados metálicos», «figura del dragón»…"),
  seccion: shortText(40).optional().describe("cartas, figuras, merch-anime, videojuegos, juegos-de-mesa o accesorios"),
  precio_max_euros: euros.optional(),
  solo_disponibles: z.boolean().optional().describe("true para dejar fuera lo agotado"),
});

const verSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]{1,80}$/).describe("El final del enlace del producto: /producto/<slug>"),
});

const caminoSchema = z.strictObject({
  seccion: shortText(40).optional(),
});

const pedidoSchema = z.strictObject({
  codigo: z.string().trim().toUpperCase().regex(/^BA-[A-Z0-9]{6}$/).describe("Código del pedido, tipo BA-XXXXXX"),
  correo: shortText(120).describe("El correo tal y como aparece en el mensaje (por ejemplo [correo-1])"),
});

const reservaSchema = z.strictObject({
  codigo: z.string().trim().toUpperCase().regex(/^RV-[A-Z0-9]{6}$/).describe("Código de la reserva, tipo RV-XXXXXX"),
  correo: shortText(120).describe("El correo tal y como aparece en el mensaje (por ejemplo [correo-1])"),
});

const recomendarSchema = z.strictObject({
  seccion: shortText(40).optional(),
  universo: shortText(60).optional().describe("Universo o saga, p. ej. «Crónicas de Vellum»"),
  presupuesto_max_euros: euros.optional(),
});

type Tool<S extends z.ZodType> = {
  name: string;
  description: string;
  schema: S;
  run: (args: z.output<S>, ctx: ToolContext) => Promise<unknown>;
};

const tool = <S extends z.ZodType>(t: Tool<S>) => t;

export const TOOLS = [
  tool({
    name: "buscar_productos",
    description: "Busca en el catálogo de la tienda. Devuelve hasta 6 productos con precio y disponibilidad.",
    schema: buscarSchema,
    run: async (a) => {
      const where: SQL[] = [];
      if (a.texto) {
        where.push(
          sql`(${vCatalogo.searchVector} @@ websearch_to_tsquery('spanish', ${a.texto}) or ${a.texto.toLowerCase()} <% lower(${vCatalogo.name}))`,
        );
      }
      if (a.seccion) where.push(sectionOrName(a.seccion));
      if (a.precio_max_euros) where.push(sql`${vCatalogo.fromCents} <= ${Math.round(a.precio_max_euros * 100)}`);
      if (a.solo_disponibles) where.push(sql`(${vCatalogo.onHand} > 0 or ${vCatalogo.reservable} > 0)`);
      const rows = await readOnly((tx) =>
        tx
          .select(card)
          .from(vCatalogo)
          .where(and(...where))
          .orderBy(
            desc(sql`${vCatalogo.onHand} > 0`),
            ...(a.texto ? [desc(sql`ts_rank(${vCatalogo.searchVector}::tsvector, websearch_to_tsquery('spanish', ${a.texto}))`)] : []),
            asc(vCatalogo.name),
          )
          .limit(MAX_ITEMS),
      );
      return { productos: rows.map(toCard) };
    },
  }),
  tool({
    name: "ver_producto",
    description: "Ficha de un producto concreto: resumen y cada variante con su precio y stock.",
    schema: verSchema,
    run: async ({ slug }) => {
      const [product, variants] = await readOnly(async (tx) => [
        (await tx.select({ ...card, resumen: vCatalogo.summary }).from(vCatalogo).where(eq(vCatalogo.slug, slug)))[0],
        await tx.select().from(vStock).where(eq(vStock.slug, slug)).orderBy(asc(vStock.position)),
      ] as const);
      if (!product) return { encontrado: false };
      return {
        ...toCard(product),
        resumen: product.resumen.slice(0, 300),
        variantes: variants.map((v) => ({
          variante: v.label,
          precio: formatPrice(v.priceCents),
          antes: v.compareAtCents ? formatPrice(v.compareAtCents) : null,
          disponibilidad: availability(v.onHand, v.reservable, v.nextArrival),
        })),
      };
    },
  }),
  tool({
    name: "reservas_disponibles",
    description: "Productos agotados que vienen de camino y se pueden reservar sin pagar, por fecha de llegada.",
    schema: caminoSchema,
    run: async (a) => {
      const rows = await readOnly((tx) =>
        tx
          .select(card)
          .from(vCatalogo)
          .where(and(eq(vCatalogo.onHand, 0), gt(vCatalogo.reservable, 0), a.seccion ? sectionOrName(a.seccion) : undefined))
          .orderBy(asc(vCatalogo.nextArrival), asc(vCatalogo.name))
          .limit(MAX_ITEMS),
      );
      return { productos: rows.map(toCard) };
    },
  }),
  tool({
    name: "estado_pedido",
    description: "Estado de un pedido. Necesita el código y el correo con el que se hizo; si no coinciden no da ningún dato.",
    schema: pedidoSchema,
    run: async ({ codigo, correo }, ctx) => {
      const email = resolveEmail(correo, ctx);
      if (!email) return NO_EMAIL;
      await consume("orderLookup", ctx.client);
      const found = await readOnly(async (tx) => {
        const [o] = await tx
          .select()
          .from(vEstadoPedido)
          .where(and(eq(vEstadoPedido.code, codigo), eq(vEstadoPedido.emailHash, emailHash(email))));
        if (!o) return null;
        const lines = await tx.select().from(vPedidoLineas).where(eq(vPedidoLineas.code, codigo));
        return { o, lines };
      });
      if (!found) return { encontrado: false, motivo: "El código y el correo no coinciden con ningún pedido." };
      return {
        encontrado: true,
        codigo,
        estado: ORDER_STATUS_LABEL[found.o.status as OrderStatus] ?? found.o.status,
        fecha: formatDateTime(found.o.createdAt),
        total: formatPrice(found.o.totalCents),
        lineas: found.lines.slice(0, 10).map((l) => `${l.quantity} × ${l.productName} (${l.variantLabel})`),
        mas_detalle: "/pedido",
      };
    },
  }),
  tool({
    name: "estado_reserva",
    description: "Estado de una reserva. Necesita el código y el correo con el que se hizo.",
    schema: reservaSchema,
    run: async ({ codigo, correo }, ctx) => {
      const email = resolveEmail(correo, ctx);
      if (!email) return NO_EMAIL;
      await consume("orderLookup", ctx.client);
      const [r] = await readOnly((tx) =>
        tx
          .select()
          .from(vEstadoReserva)
          .where(and(eq(vEstadoReserva.code, codigo), eq(vEstadoReserva.emailHash, emailHash(email)))),
      );
      if (!r) return { encontrado: false, motivo: "El código y el correo no coinciden con ninguna reserva." };
      return {
        encontrado: true,
        codigo,
        estado: RESERVATION_STATUS_LABEL[r.status as ReservationStatus] ?? r.status,
        producto: `${r.quantity} × ${r.productName} (${r.variantLabel})`,
        llega_hacia: formatShortDate(r.expectedOn),
      };
    },
  }),
  tool({
    name: "recomendar",
    description: "Sugerencias de cosas que hay en stock, con las piezas raras y épicas primero. Útil para regalos.",
    schema: recomendarSchema,
    run: async (a) => {
      const rows = await readOnly((tx) =>
        tx
          .select(card)
          .from(vCatalogo)
          .where(
            and(
              gt(vCatalogo.onHand, 0),
              a.seccion ? sectionOrName(a.seccion) : undefined,
              a.universo ? sql`lower(${vCatalogo.universeName}) like ${likePattern(a.universo)}` : undefined,
              a.presupuesto_max_euros ? sql`${vCatalogo.fromCents} <= ${Math.round(a.presupuesto_max_euros * 100)}` : undefined,
            ),
          )
          // las raras primero y, dentro de eso, un orden que cambia cada día
          .orderBy(sql`case ${vCatalogo.rarity} when 'epic' then 0 when 'rare' then 1 else 2 end`, sql`md5(${vCatalogo.slug} || current_date)`)
          .limit(4),
      );
      return { productos: rows.map(toCard) };
    },
  }),
];

export type ToolName = (typeof TOOLS)[number]["name"];

export type ToolSpec = { name: string; description: string; parameters: Record<string, unknown> };

// Esquema JSON de cada herramienta para el proveedor (sale del mismo Zod que valida).
export function toolSpecs(): ToolSpec[] {
  return TOOLS.map((t) => {
    const { $schema: _ignored, ...parameters } = z.toJSONSchema(t.schema, { io: "input" }) as Record<string, unknown>;
    void _ignored;
    return { name: t.name, description: t.description, parameters };
  });
}

const MAX_RESULT_CHARS = 4_000;

// Ejecuta una llamada que pide el modelo. Nunca lanza: los fallos vuelven como { error }
// para que el modelo se lo explique a la persona.
export async function runTool(name: string, args: unknown, ctx: ToolContext): Promise<Record<string, unknown>> {
  const t = TOOLS.find((x) => x.name === name);
  if (!t) return { error: `No existe la herramienta «${String(name).slice(0, 40)}».` };
  const parsed = t.schema.safeParse(args ?? {});
  if (!parsed.success) return { error: "Parámetros no válidos.", detalle: parsed.error.issues.slice(0, 3).map((i) => i.message) };
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- cada herramienta valida su propio tipo arriba
    const result = (await t.run(parsed.data as any, ctx)) as Record<string, unknown>;
    return JSON.stringify(result).length > MAX_RESULT_CHARS ? { error: "Resultado demasiado largo." } : result;
  } catch (err) {
    if (err instanceof DomainError) return { error: err.message };
    console.error(err);
    return { error: "La consulta ha fallado." };
  }
}
