import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Gallery } from "@/components/product/Gallery";
import { ProductGrid } from "@/components/product/ProductGrid";
import { PurchaseBox } from "@/components/product/PurchaseBox";
import { WishButton } from "@/components/product/WishButton";
import { RarityMark } from "@/components/product/RarityMark";
import { JsonLd } from "@/components/seo/JsonLd";
import { productJsonLd } from "@/lib/json-ld";
import { env } from "@/server/env";
import { getProductPage, getSitemapData } from "@/server/services/catalog";
import styles from "./page.module.css";

// Las fichas se generan en el build (y se refrescan con la caché del catálogo): así el
// <head> lleva ya título y descripción, sin esperar a la base de datos.
export async function generateStaticParams() {
  const { products } = await getSitemapData();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductPage(slug);
  if (!product) return { title: "Producto no encontrado" };
  return {
    title: product.name,
    description: product.summary,
    alternates: { canonical: `/producto/${product.slug}` },
  };
}

export default function ProductoPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <main id="contenido">
      <Suspense fallback={<p className={styles.cargando}>Buscando en el desván…</p>}>
        <Ficha slug={params.then((p) => p.slug)} />
      </Suspense>
    </main>
  );
}

async function Ficha({ slug: slugPromise }: { slug: Promise<string> }) {
  const product = await getProductPage(await slugPromise);
  if (!product) notFound();

  return (
    <>
      <JsonLd data={productJsonLd(product, env().NEXT_PUBLIC_SITE_URL)} />
      <article className={styles.ficha} data-seccion={product.parentCategory?.slug ?? product.categorySlug}>
        <div className={styles.galeria}>
          <Gallery images={product.images} rarity={product.rarity} />
        </div>

        <div className={styles.info}>
          <nav aria-label="Migas de pan" className={styles.migas}>
            <Link href="/tienda">Tienda</Link>
            {product.parentCategory && (
              <>
                {" "}
                / <Link href={`/tienda/${product.parentCategory.slug}`}>{product.parentCategory.name}</Link>
              </>
            )}{" "}
            /{" "}
            <Link
              href={`/tienda/${product.parentCategory?.slug ?? product.categorySlug}?sub=${product.categorySlug}`}
            >
              {product.categoryName}
            </Link>
          </nav>

          {product.universeName && (
            <p className={styles.universo}>
              <Link href={`/tienda?universo=${product.universeSlug}`}>{product.universeName}</Link>
            </p>
          )}

          <h1>{product.name}</h1>
          <div className={styles.sello}>
            <RarityMark rarity={product.rarity} />
          </div>
          <p className={styles.resumen}>{product.summary}</p>

          <PurchaseBox
            variants={product.variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              label: v.label,
              priceCents: v.priceCents,
              compareAtCents: v.compareAtCents,
              isDefault: v.isDefault,
              availability: v.availability,
            }))}
          />

          <Suspense fallback={null}>
            <WishButton slug={product.slug} />
          </Suspense>

          <div className={styles.descripcion}>
            <h2>Lo que hay que saber</h2>
            <p>{product.description}</p>
          </div>

          {product.tags.length > 0 && (
            <ul role="list" className={styles.etiquetas} aria-label="Etiquetas">
              {product.tags.map((t) => (
                <li key={t.slug}>
                  <Link href={`/tienda?etiqueta=${t.slug}`}>{t.name}</Link>
                </li>
              ))}
            </ul>
          )}

          {product.universeTagline && (
            <aside className={styles.universoCaja} style={{ borderColor: product.universeAccent ?? undefined }}>
              <p className={styles.universoTitulo}>Sobre {product.universeName}</p>
              <p>{product.universeTagline}</p>
            </aside>
          )}
        </div>
      </article>

      <section className={styles.resenas} aria-labelledby="resenas">
        <h2 id="resenas">
          Opiniones
          {product.rating && (
            <span className={styles.media}>
              {" "}
              · {product.rating.average.toLocaleString("es-ES")} de 5 ({product.rating.count})
            </span>
          )}
        </h2>
        {product.reviews.length === 0 ? (
          <p className={styles.sinResenas}>Nadie ha dicho nada todavía. El primero siempre es el más valiente.</p>
        ) : (
          <ul role="list">
            {product.reviews.map((r) => (
              <li key={r.id} className={styles.resena}>
                <p className={styles.estrellas} aria-label={`${r.rating} de 5`}>
                  {"★".repeat(r.rating)}
                  <span aria-hidden="true" className={styles.apagadas}>
                    {"★".repeat(5 - r.rating)}
                  </span>
                </p>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
                <p className={styles.autor}>— {r.authorName}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {product.related.length > 0 && (
        <section className={styles.relacionados} aria-labelledby="relacionados">
          <h2 id="relacionados">En el mismo cajón</h2>
          <ProductGrid products={product.related} />
        </section>
      )}
    </>
  );
}
