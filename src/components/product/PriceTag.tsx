import { formatPrice } from "@/lib/format";
import styles from "./PriceTag.module.css";

type Props = {
  cents: number;
  compareAtCents?: number | null;
  from?: boolean;
  size?: "sm" | "lg";
};

// Pastilla clara con el precio (y el de antes tachado si hay rebaja).
export function PriceTag({ cents, compareAtCents, from = false, size = "sm" }: Props) {
  return (
    <span className={styles.tag} data-size={size}>
      {from && <span className={styles.from}>desde</span>}
      <span className="precio">{formatPrice(cents)}</span>
      {compareAtCents ? (
        <s className={styles.before}>
          <span className="visualmente-oculto">antes </span>
          {formatPrice(compareAtCents)}
        </s>
      ) : null}
    </span>
  );
}
