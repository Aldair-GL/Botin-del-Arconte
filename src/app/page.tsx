import Image from "next/image";
import Link from "next/link";
import { PriceTag } from "@/components/product/PriceTag";
import { ProductCard } from "@/components/product/ProductCard";
import { RarityMark } from "@/components/product/RarityMark";
import { StockBadge } from "@/components/product/StockBadge";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatShortDate } from "@/lib/format";
import { siteJsonLd } from "@/lib/json-ld";
import { env } from "@/server/env";
import { getHomeData } from "@/server/services/catalog";
import styles from "./page.module.css";

export default async function Portada() {
  const { featured, novelties, upcoming, categories } = await getHomeData();

  return (
    <main id="contenido" className={styles.portada}>
      <JsonLd data={siteJsonLd(env().NEXT_PUBLIC_SITE_URL)} />
      <h1 className="visualmente-oculto">El Botín del Arconte: cartas, figuras y juegos de mesa</h1>

      <section className={styles.mesa} aria-labelledby="pieza">
        {featured && (
          <article className={styles.nota}>
            <p className={styles.antetitulo}>La pieza de la semana</p>
            <div className={styles.notaImagen}>
              {featured.cover && (
                <Image src={featured.cover} alt="" width={400} height={500} unoptimized priority />
              )}
              <span className={styles.notaSello}>
                <RarityMark rarity={featured.rarity} />
              </span>
            </div>
            <div className={styles.notaTexto}>
              <h2 id="pieza">
                <Link href={`/producto/${featured.slug}`}>{featured.name}</Link>
              </h2>
              <p>{featured.summary}</p>
              <p className={styles.notaPie}>
                <PriceTag cents={featured.priceCents} from={featured.hasPriceRange} size="lg" />
                <StockBadge availability={featured.availability} />
              </p>
            </div>
          </article>
        )}

        <div className={styles.novedades}>
          <h2 className={styles.rotulo}>Recién llegado al desván</h2>
          <ul role="list">
            {novelties.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className={styles.recibos} aria-labelledby="camino">
          <div className={styles.recibosCabecera}>
            <h2 id="camino">Viene de camino</h2>
            <p>
              Agotado aquí, pero ya está en la furgoneta. Resérvalo con tu correo y te lo
              guardamos; sin cuenta y sin pagar nada por adelantado.
            </p>
            <Link href="/tienda?disp=reserva">Ver todo lo reservable</Link>
          </div>
          <ol role="list" className={styles.tiraRecibos}>
            {upcoming.map((p) => (
              <li key={p.slug} className={styles.recibo}>
                <p className={styles.reciboFecha}>
                  {p.availability.kind === "reservable" && p.availability.arrives
                    ? `llega el ${formatShortDate(p.availability.arrives)}`
                    : "fecha por confirmar"}
                </p>
                <h3>
                  <Link href={`/producto/${p.slug}`}>{p.name}</Link>
                </h3>
                <p className={styles.reciboLinea}>
                  <span>{p.universeName ?? p.categoryName}</span>
                  <PriceTag cents={p.priceCents} from={p.hasPriceRange} />
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className={styles.cajones} aria-labelledby="secciones">
        <h2 id="secciones" className={styles.rotulo}>
          Los cajones del archivador
        </h2>
        <ul role="list">
          {categories.map((c, i) => (
            <li key={c.slug} data-i={i}>
              <Link href={`/tienda/${c.slug}`} className={styles.cajon}>
                <span className={styles.cajonNumero}>{String(i + 1).padStart(2, "0")}</span>
                <span className={styles.cajonNombre}>{c.name}</span>
                <span className={styles.cajonTexto}>{c.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.normas} aria-labelledby="normas">
        <h2 id="normas">Las normas de la casa</h2>
        <ol>
          <li>
            <strong>No hace falta cuenta.</strong> Compras, reservas y sigues tu pedido con un enlace
            que te mandamos. La cuenta es para quien quiera guardar su lista de deseos.
          </li>
          <li>
            <strong>Lo raro se nota.</strong> Las piezas raras llevan sello y las épicas, brillo. Las
            comunes no llevan nada, y no pasa nada.
          </li>
          <li>
            <strong>Si no está, se reserva.</strong> Si algo viene de otra tienda o del almacén, te
            decimos cuándo llega y te lo apartamos.
          </li>
        </ol>
      </section>
    </main>
  );
}
