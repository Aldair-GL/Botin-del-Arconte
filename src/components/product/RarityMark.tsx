import styles from "./RarityMark.module.css";

const LABELS = { common: "Común", rare: "Rara", epic: "Épica" } as const;

export function RarityMark({ rarity }: { rarity: keyof typeof LABELS }) {
  // las comunes no llevan sello: si todo es especial, nada lo es
  if (rarity === "common") return null;
  return (
    <span className={styles.mark} data-rarity={rarity}>
      {LABELS[rarity]}
    </span>
  );
}
