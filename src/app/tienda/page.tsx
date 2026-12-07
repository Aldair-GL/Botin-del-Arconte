import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton, CatalogView } from "@/components/catalog/CatalogView";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Todo el catálogo: cartas, figuras, merchandising, videojuegos, juegos de mesa y accesorios.",
};

export default function TiendaPage({ searchParams }: PageProps<"/tienda">) {
  return (
    <main id="contenido">
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogView categorySlug={Promise.resolve(null)} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
