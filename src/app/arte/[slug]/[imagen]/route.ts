import { renderIllustration } from "@/server/art/illustration";
import { getArtInfo } from "@/server/services/catalog";

// /arte/<slug>/1.svg y /arte/<slug>/2.svg
export async function GET(_req: Request, ctx: RouteContext<"/arte/[slug]/[imagen]">) {
  const { slug, imagen } = await ctx.params;
  const match = /^([12])\.svg$/.exec(imagen);
  if (!match || !/^[a-z0-9-]{1,80}$/.test(slug)) return new Response("No encontrado", { status: 404 });

  const info = await getArtInfo(slug);
  if (!info) return new Response("No encontrado", { status: 404 });

  const svg = renderIllustration({
    name: info.name,
    topCategorySlug: info.topCategorySlug,
    categorySlug: info.categorySlug,
    rarity: info.rarity,
    accent: info.accent,
    universeSlug: info.universeSlug,
    view: match[1] === "2" ? 2 : 1,
  });

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      // un SVG servido suelto no debería poder ejecutar nada
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
