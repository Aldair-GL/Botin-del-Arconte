import { z } from "zod";

// Los parámetros de la URL del catálogo. Están en español porque se ven en la barra de direcciones.
// Lo que no se entiende se ignora en vez de dar error: un enlace viejo o mal copiado
// tiene que seguir mostrando algo.

const slug = z.string().regex(/^[a-z0-9-]{1,60}$/);

function list<T extends z.ZodType>(item: T) {
  return z.preprocess((value) => {
    const values = value === undefined ? [] : Array.isArray(value) ? value : [value];
    return [...new Set(values)].filter((v) => item.safeParse(v).success).slice(0, 20);
  }, z.array(item));
}

// ojo: un input vacío llega como "" y z.coerce lo convertiría en 0
const euros = z.preprocess(
  (v) => (v === "" || Array.isArray(v) ? undefined : v),
  z.coerce.number().min(0).max(10_000).optional(),
).catch(undefined);

export const RAREZAS = { comun: "common", rara: "rare", epica: "epic" } as const;
export type RarezaUrl = keyof typeof RAREZAS;

export const ORDENES = ["destacados", "relevancia", "novedades", "precio-asc", "precio-desc", "nombre"] as const;
export type Orden = (typeof ORDENES)[number];

export const catalogQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(80)
    .optional()
    .catch(undefined)
    .transform((v) => (v ? v : undefined)),
  sub: list(slug),
  universo: list(slug),
  rareza: list(z.enum(["comun", "rara", "epica"])),
  etiqueta: list(slug),
  disp: z.enum(["stock", "reserva"]).optional().catch(undefined),
  min: euros,
  max: euros,
  orden: z.enum(ORDENES).optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).max(500).catch(1).default(1),
});

export type CatalogQuery = z.output<typeof catalogQuerySchema>;

export function parseCatalogQuery(raw: Record<string, string | string[] | undefined>): CatalogQuery {
  return catalogQuerySchema.parse(raw);
}

// Para construir enlaces (quitar un filtro, cambiar de página) sin perder el resto.
export function catalogQueryToSearchParams(query: Partial<CatalogQuery>): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  for (const key of ["sub", "universo", "rareza", "etiqueta"] as const) {
    for (const v of query[key] ?? []) params.append(key, v);
  }
  if (query.disp) params.set("disp", query.disp);
  if (query.min !== undefined) params.set("min", String(query.min));
  if (query.max !== undefined) params.set("max", String(query.max));
  if (query.orden) params.set("orden", query.orden);
  if (query.pagina && query.pagina > 1) params.set("pagina", String(query.pagina));
  return params;
}
