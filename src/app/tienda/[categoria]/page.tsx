import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton, CatalogView } from "@/components/catalog/CatalogView";
import { getCategoryTree } from "@/server/services/catalog";

// las secciones son pocas y fijas: así su <title> y su descripción van en el HTML desde el principio
export async function generateStaticParams() {
  return (await getCategoryTree()).map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tienda/[categoria]">): Promise<Metadata> {
  const { categoria } = await params;
  const category = (await getCategoryTree()).find((c) => c.slug === categoria);
  if (!category) return { title: "Sección no encontrada" };
  return { title: category.name, description: category.blurb ?? undefined };
}

export default function CategoriaPage({ params, searchParams }: PageProps<"/tienda/[categoria]">) {
  return (
    <main id="contenido">
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogView categorySlug={params.then((p) => p.categoria)} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
