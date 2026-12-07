import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/server/services/catalog";
import { PriceTag } from "./PriceTag";
import { RarityMark } from "./RarityMark";
import { StockBadge } from "./StockBadge";
import styles from "./ProductCard.module.css";

type Props = {
  product: ProductCardData;
  // la primera fila de la portada se carga con prioridad
  priority?: boolean;
  headingLevel?: "h2" | "h3";
};

export function ProductCard({ product, priority = false, headingLevel: Heading = "h3" }: Props) {
  return (
    <article className={styles.ficha} data-rarity={product.rarity}>
      <div className={styles.imagen}>
        {product.cover && (
          <Image
            src={product.cover}
            alt=""
            width={400}
            height={500}
            unoptimized
            priority={priority}
            sizes="(min-width: 64rem) 22vw, (min-width: 40rem) 30vw, 46vw"
          />
        )}
        <span className={styles.sello}>
          <RarityMark rarity={product.rarity} />
        </span>
      </div>

      <div className={styles.texto}>
        <p className={styles.origen}>{product.universeName ?? product.categoryName}</p>
        <Heading className={styles.nombre}>
          <Link href={`/producto/${product.slug}`}>{product.name}</Link>
        </Heading>
        <StockBadge availability={product.availability} />
      </div>

      <div className={styles.precio}>
        <PriceTag
          cents={product.priceCents}
          compareAtCents={product.compareAtCents}
          from={product.hasPriceRange}
        />
      </div>
    </article>
  );
}
