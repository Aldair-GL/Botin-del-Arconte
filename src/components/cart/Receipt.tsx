import { formatPrice } from "@/lib/format";
import { FREE_SHIPPING_FROM_CENTS, type Totals } from "@/server/services/pricing";
import styles from "./Cart.module.css";

// El resumen como un tique de caja. Lo usan el carrito y la página de pago.
export function Receipt({ totals, children }: { totals: Totals; children?: React.ReactNode }) {
  const progress = Math.min(100, Math.round((totals.subtotalCents / FREE_SHIPPING_FROM_CENTS) * 100));

  return (
    <aside className={styles.tique} aria-label="Resumen">
      <p className={styles.tiqueCabecera}>El Botín del Arconte · tique</p>
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd className="precio">{formatPrice(totals.subtotalCents)}</dd>
        </div>
        <div>
          <dt>Envío</dt>
          <dd className="precio">{totals.shippingCents === 0 && totals.subtotalCents > 0 ? "gratis" : formatPrice(totals.shippingCents)}</dd>
        </div>
        <div className={styles.total}>
          <dt>Total</dt>
          <dd className="precio">{formatPrice(totals.totalCents)}</dd>
        </div>
      </dl>

      {totals.missingForFreeShippingCents > 0 && (
        <div className={styles.envio}>
          <p>
            Te faltan <strong className="precio">{formatPrice(totals.missingForFreeShippingCents)}</strong> para el envío
            gratis.
          </p>
          <div className={styles.barra} role="presentation">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <p className={styles.simulado}>Simulación: no se cobra nada.</p>
      {children}
    </aside>
  );
}
