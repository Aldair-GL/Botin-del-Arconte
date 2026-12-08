import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/server/services/catalog";
import { PriceTag } from "./PriceTag";
import { RarityMark } from "./RarityMark";
import { StockBadge } from "./StockBadge";
import { Tilt } from "./Tilt";
import styles from "./ProductCard.module.css";

type Props = {
  product: ProductCardData;
  // la primera fila de la portada se carga con prioridad
  priority?: boolean;
  headingLevel?: "h2" | "h3";
};

export function ProductCard({ product, priority = false, headingLevel: Heading = "h3" }: Props) {
  return (
    <Tilt className={styles.marco}>
      <article className={styles.ficha} data-rarity={product.rarity} data-seccion={product.section}>
        <div className={styles.imagen}>
          {product.cover && (
            <Image
              src={product.cover}
              alt=""
              width={400}
              height={500}
              unoptimized
              loading={priority ? "eager" : undefined}
              sizes="(min-width: 64rem) 22vw, (min-width: 40rem) 30vw, 46vw"
            />
          )}
          <span className={styles.sello}>
            <RarityMark rarity={product.rarity} />
          </span>
          <span className={styles.holo} aria-hidden="true" />
        </div>

        <div className={styles.texto}>
          <p className={styles.origen}>{product.universeName ?? product.categoryName}</p>
          <Heading className={styles.nombre}>
            <Link href={`/producto/${product.slug}`}>{product.name}</Link>
          </Heading>
        </div>

        <div className={styles.pie}>
          <StockBadge availability={product.availability} />
          <PriceTag
            cents={product.priceCents}
            compareAtCents={product.compareAtCents}
            from={product.hasPriceRange}
          />
        </div>
      </article>
    </Tilt>
  );
}
