import Link from "next/link";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/server/services/order-status";
import type { OrderView } from "@/server/services/orders";
import styles from "./Order.module.css";

const PASOS: OrderStatus[] = ["pending", "preparing", "shipped", "delivered"];

// Vale para el enlace con token y para la consulta con código + correo:
// en la segunda `shipping` viene a null y no se pinta la dirección.
export function OrderDetail({ order, children }: { order: OrderView; children?: React.ReactNode }) {
  const cancelled = order.status === "cancelled";
  const reached = PASOS.indexOf(order.status);

  return (
    <article className={styles.pedido} aria-labelledby="pedido-codigo">
      <header className={styles.cabecera}>
        <p className={styles.etiqueta}>Pedido</p>
        <h2 id="pedido-codigo" className={styles.codigo}>
          {order.code}
        </h2>
        <p>
          Estado: <strong className={cancelled ? styles.cancelado : undefined}>{ORDER_STATUS_LABEL[order.status]}</strong>
          {" · "}
          {formatDateTime(order.createdAt)}
        </p>
      </header>

      {!cancelled && (
        <ol className={styles.pasos} aria-label="Progreso del pedido">
          {PASOS.map((paso, i) => (
            <li key={paso} data-hecho={i <= reached || undefined} aria-current={i === reached ? "step" : undefined}>
              {ORDER_STATUS_LABEL[paso]}
            </li>
          ))}
        </ol>
      )}

      <table className={styles.tabla}>
        <caption className="visualmente-oculto">Artículos del pedido</caption>
        <thead>
          <tr>
            <th scope="col">Artículo</th>
            <th scope="col">Uds.</th>
            <th scope="col">Importe</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.sku}>
              <td>
                <Link href={`/producto/${item.productSlug}`}>{item.productName}</Link>
                {item.variantLabel && <span className={styles.variante}> · {item.variantLabel}</span>}
              </td>
              <td>{item.quantity}</td>
              <td className="precio">{formatPrice(item.unitPriceCents * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>Envío</th>
            <td className="precio">{order.shippingCents === 0 ? "gratis" : formatPrice(order.shippingCents)}</td>
          </tr>
          <tr className={styles.total}>
            <th scope="row" colSpan={2}>Total</th>
            <td className="precio">{formatPrice(order.totalCents)}</td>
          </tr>
        </tfoot>
      </table>

      {order.shipping && (
        <section className={styles.envio} aria-labelledby="pedido-envio">
          <h3 id="pedido-envio">Envío (imaginario)</h3>
          <address>
            {order.shipping.fullName}
            <br />
            {order.shipping.address}
            <br />
            {order.shipping.city}
          </address>
        </section>
      )}

      <section aria-labelledby="pedido-historial">
        <h3 id="pedido-historial">Historial</h3>
        <ol className={styles.historial}>
          {order.events.map((e, i) => (
            <li key={i}>
              <time dateTime={new Date(e.at).toISOString()}>{formatDateTime(e.at)}</time>
              <span>
                {ORDER_STATUS_LABEL[e.status]}
                {e.note ? ` — ${e.note}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {children}
    </article>
  );
}
