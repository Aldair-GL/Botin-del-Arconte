import { formatShortDate } from "@/lib/format";
import type { Availability } from "@/server/services/availability";
import styles from "./StockBadge.module.css";

export function stockText(a: Availability): string {
  switch (a.kind) {
    case "in_stock":
      return "En stock";
    case "low_stock":
      return a.units === 1 ? "Queda 1" : `Quedan ${a.units}`;
    case "reservable":
      return a.arrives ? `Para reservar · llega el ${formatShortDate(a.arrives)}` : "Para reservar";
    case "sold_out":
      return "Agotado";
  }
}

export function StockBadge({ availability }: { availability: Availability }) {
  return (
    <span className={styles.badge} data-kind={availability.kind}>
      {stockText(availability)}
    </span>
  );
}
