import type { MetadataRoute } from "next";
import { env } from "@/server/env";

// Fuera de los buscadores: lo privado (cuenta, panel, enlaces con token) y lo que no
// aporta nada indexado (carrito, caja, API).
export default function robots(): MetadataRoute.Robots {
  const site = env().NEXT_PUBLIC_SITE_URL;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/cuenta", "/caja", "/carrito", "/pedido/", "/reserva/", "/boletin/confirmar/", "/boletin/baja/"],
    },
    sitemap: `${site}/sitemap.xml`,
  };
}
