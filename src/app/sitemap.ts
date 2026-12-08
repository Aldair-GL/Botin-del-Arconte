import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { getSitemapData } from "@/server/services/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const { products, categories } = await getSitemapData();
  return [
    { url: site, changeFrequency: "daily", priority: 1 },
    { url: `${site}/tienda`, changeFrequency: "daily", priority: 0.8 },
    { url: `${site}/boletin`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site}/ayuda`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site}/tiendas`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${site}/legal`, changeFrequency: "yearly", priority: 0.1 },
    ...categories.map((slug) => ({ url: `${site}/tienda/${slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${site}/producto/${p.slug}`, lastModified: p.updatedAt, priority: 0.6 })),
  ];
}
