import Image from "next/image";
import Link from "next/link";
import { PriceTag } from "@/components/product/PriceTag";
import { ProductCard } from "@/components/product/ProductCard";
import { StockBadge } from "@/components/product/StockBadge";
import { Tilt } from "@/components/product/Tilt";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatShortDate } from "@/lib/format";
import { siteJsonLd } from "@/lib/json-ld";
import { seccion } from "@/lib/secciones";
import { env } from "@/server/env";
import { getHomeData } from "@/server/services/catalog";
import recreativa from "../../public/fotos/recreativa.webp";
import torres from "../../public/fotos/torres-dados.webp";
import styles from "./page.module.css";

const CINTA = [
  "Envío imaginario gratis",
  "Reserva sin pagar nada",
  "Sin cuenta si no quieres",
  "Cartas con brillo de verdad (de CSS)",
  "Abierto de madrugada",
  "Cero cobros reales",
];

export default async function Portada() {
  const { featured, novelties, upcoming, categories } = await getHomeData();

  return (
    <main id="contenido" className={styles.portada}>
      <JsonLd data={siteJsonLd(env().NEXT_PUBLIC_SITE_URL)} />

      {/* ── la entrada ── */}
      <section className={styles.entrada} aria-labelledby="titular">
        <Image
          src={recreativa}
          alt=""
          fill
          preload
          quality={50}
          placeholder="blur"
          sizes="100vw"
          className={styles.entradaFoto}
        />
        <div className={styles.entradaDentro}>
          <div className={styles.entradaTexto}>
            <p className={styles.antetitulo}>Tienda friki · abierta de noche</p>
            <h1 id="titular">
              Cartas, figuras y dados para tu <span className={styles.subrayado}>próxima partida</span>
            </h1>
            <p className={styles.entradilla}>
              Seis secciones y cincuenta piezas de universos que no existen. Mira, trastea, llena el
              carrito: aquí nadie te va a cobrar nada.
            </p>
            <div className={styles.botones}>
              <Link href="/tienda" className="boton">
                Entrar en la tienda <span aria-hidden="true">→</span>
              </Link>
              <Link href="/tienda?disp=reserva" className="boton-hueco">
                Lo que viene de camino
              </Link>
            </div>
          </div>

          {featured && (
            <Tilt className={styles.estrellaMarco}>
              <article className={styles.estrella} data-seccion={featured.section}>
                <p className={styles.estrellaEtiqueta}>La pieza de la semana</p>
                {featured.cover && (
                  <Image
                    src={featured.cover}
                    alt=""
                    width={400}
                    height={500}
                    unoptimized
                    loading="eager"
                    className={styles.estrellaImagen}
                  />
                )}
                <span className={styles.estrellaHolo} aria-hidden="true" />
                <div className={styles.estrellaTexto}>
                  <h2>
                    <Link href={`/producto/${featured.slug}`}>{featured.name}</Link>
                  </h2>
                  <p>{featured.summary}</p>
                  <div className={styles.estrellaPie}>
                    <PriceTag cents={featured.priceCents} from={featured.hasPriceRange} size="lg" />
                    <StockBadge availability={featured.availability} />
                  </div>
                </div>
              </article>
            </Tilt>
          )}
        </div>
      </section>

      {/* ── cinta que corre ── */}
      <div className={styles.cinta} aria-hidden="true">
        <div className={styles.cintaPista}>
          {[...CINTA, ...CINTA].map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </div>
      </div>

      {/* ── secciones ── */}
      <section className={styles.bloque} aria-labelledby="secciones">
        <div className={styles.bloqueCabecera}>
          <h2 id="secciones">Elige tu partida</h2>
          <Link href="/tienda">Todo el catálogo →</Link>
        </div>
        <ul role="list" className={styles.baldosas}>
          {categories.map((c) => {
            const s = seccion(c.slug);
            return (
              <li key={c.slug} data-seccion={c.slug}>
                <Link href={`/tienda/${c.slug}`} className={styles.baldosa}>
                  <Image src={s.foto} alt="" fill sizes="(min-width: 64rem) 33vw, 50vw" className={styles.baldosaFoto} />
                  <span className={styles.baldosaTexto}>
                    <span className={styles.baldosaGancho}>{s.gancho}</span>
                    <span className={styles.baldosaNombre}>{c.name}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── novedades ── */}
      <section className={styles.bloque} aria-labelledby="novedades">
        <div className={styles.bloqueCabecera}>
          <h2 id="novedades">Recién llegado al desván</h2>
          <Link href="/tienda?orden=novedades">Ver más novedades →</Link>
        </div>
        <ul role="list" className={styles.rejilla}>
          {novelties.map((p, i) => (
            <li key={p.slug}>
              <ProductCard product={p} priority={i < 4} />
            </li>
          ))}
        </ul>
      </section>

      {/* ── banda de rol ── */}
      <section className={styles.banda} aria-labelledby="rol">
        <Image src={torres} alt="" fill quality={50} placeholder="blur" sizes="100vw" className={styles.bandaFoto} />
        <div className={styles.bandaTexto}>
          <p className={styles.antetitulo}>Noche de rol</p>
          <h2 id="rol">¿Primera partida? Empieza por los dados</h2>
          <p>Sets de resina, metal y hasta de cera de vela. Tirar un 20 natural sienta mejor con unos buenos.</p>
          <Link href="/tienda/accesorios?sub=dados" className="boton" data-seccion="accesorios">
            Ver los dados
          </Link>
        </div>
      </section>

      {/* ── viene de camino ── */}
      {upcoming.length > 0 && (
        <section className={styles.bloque} aria-labelledby="camino">
          <div className={styles.bloqueCabecera}>
            <div>
              <h2 id="camino">Viene de camino</h2>
              <p className={styles.bloqueNota}>
                Agotado aquí, pero ya está en la furgoneta. Resérvalo con tu correo y te lo guardamos.
              </p>
            </div>
            <Link href="/tienda?disp=reserva">Todo lo reservable →</Link>
          </div>
          <ol role="list" className={styles.camino}>
            {upcoming.map((p) => (
              <li key={p.slug} className={styles.envio} data-seccion={p.section}>
                <p className={styles.envioFecha}>
                  {p.availability.kind === "reservable" && p.availability.arrives
                    ? `Llega el ${formatShortDate(p.availability.arrives)}`
                    : "Fecha por confirmar"}
                </p>
                <h3>
                  <Link href={`/producto/${p.slug}`}>{p.name}</Link>
                </h3>
                <p className={styles.envioLinea}>
                  <span>{p.universeName ?? p.categoryName}</span>
                  <PriceTag cents={p.priceCents} from={p.hasPriceRange} />
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ── normas ── */}
      <section className={styles.bloque} aria-labelledby="normas">
        <h2 id="normas" className={styles.normasTitulo}>
          Las normas de la casa
        </h2>
        <ol className={styles.normas}>
          <li data-seccion="cartas">
            <strong>No hace falta cuenta.</strong> Compras, reservas y sigues tu pedido con un enlace que
            te mandamos. La cuenta es para quien quiera guardar su lista de deseos.
          </li>
          <li data-seccion="merch-anime">
            <strong>Lo raro se nota.</strong> Las piezas raras llevan chapa azul y las épicas, brillo
            holográfico. Pasa el ratón por encima.
          </li>
          <li data-seccion="videojuegos">
            <strong>Si no está, se reserva.</strong> Si algo viene de otra tienda o del almacén, te decimos
            cuándo llega y te lo apartamos.
          </li>
        </ol>
      </section>
    </main>
  );
}
