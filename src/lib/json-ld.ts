import type { Availability } from "@/server/services/availability";

// Datos estructurados (schema.org) para buscadores. Funciones puras: así se prueban sin Next.

const AVAILABILITY: Record<Availability["kind"], string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  reservable: "https://schema.org/PreOrder",
  sold_out: "https://schema.org/OutOfStock",
};

type ProductInput = {
  slug: string;
  name: string;
  summary: string;
  categoryName: string;
  universeName: string | null;
  images: { src: string }[];
  variants: { sku: string; label: string; priceCents: number; availability: Availability }[];
  rating: { average: number; count: number } | null;
};

export function productJsonLd(p: ProductInput, siteUrl: string) {
  const url = new URL(`/producto/${p.slug}`, siteUrl).href;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.summary,
    url,
    category: p.categoryName,
    ...(p.universeName ? { brand: { "@type": "Brand", name: p.universeName } } : {}),
    image: p.images.slice(0, 3).map((i) => new URL(i.src, siteUrl).href),
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: v.label,
      price: (v.priceCents / 100).toFixed(2),
      priceCurrency: "EUR",
      availability: AVAILABILITY[v.availability.kind],
      url,
    })),
    ...(p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.average, reviewCount: p.rating.count } } : {}),
  };
}

export function siteJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "El Botín del Arconte",
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${new URL("/tienda", siteUrl).href}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

// Para meterlo en <script type="application/ld+json">: un "</script>" dentro de un texto
// cerraría la etiqueta, así que "<" va escapado.
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
