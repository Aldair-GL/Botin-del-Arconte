import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountTabs } from "@/components/account/AccountTabs";
import styles from "@/components/account/Account.module.css";
import { formatDateTime, formatPrice, formatShortDate } from "@/lib/format";
import { requireCustomer } from "@/server/auth/session";
import * as repo from "@/server/repositories/accounts";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/server/services/order-status";
import { RESERVATION_STATUS_LABEL, type ReservationStatus } from "@/server/services/reservation-rules";

export const metadata: Metadata = { title: "Mis pedidos", robots: { index: false } };

export default function PedidosPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Mi cuenta</h1>
      <AccountTabs current="/cuenta/pedidos" />
      <Suspense fallback={<p className={styles.intro}>Buscando en el libro de cuentas…</p>}>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  const customer = await requireCustomer("/cuenta/pedidos");
  const [orders, reservations] = await Promise.all([repo.listOrders(customer.id), repo.listReservations(customer.id)]);

  return (
    <>
      <section className={styles.bloque} aria-labelledby="mis-pedidos">
        <h2 id="mis-pedidos">Pedidos</h2>
        {orders.length === 0 ? (
          <p className={styles.discreto}>Aún nada. {!customer.emailVerified && "Si compraste sin cuenta, confirma el correo para traerlos aquí."}</p>
        ) : (
          <ul role="list" className={styles.lista}>
            {orders.map((o) => (
              <li key={o.code}>
                <Link href={`/cuenta/pedidos/${o.code}`} className={styles.codigo}>
                  {o.code}
                </Link>
                <span className={styles.discreto}>{formatDateTime(o.createdAt)}</span>
                <span>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span>
                <span className="precio">{formatPrice(o.totalCents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.bloque} aria-labelledby="mis-reservas">
        <h2 id="mis-reservas">Reservas</h2>
        {reservations.length === 0 ? (
          <p className={styles.discreto}>
            Ninguna. Lo que viene de camino está en <Link href="/tienda?disp=reserva">la tienda</Link>.
          </p>
        ) : (
          <ul role="list" className={styles.lista}>
            {reservations.map((r) => (
              <li key={r.code}>
                <span className={styles.codigo}>{r.code}</span>
                <Link href={`/producto/${r.productSlug}`}>
                  {r.quantity} × {r.productName}
                </Link>
                <span>{RESERVATION_STATUS_LABEL[r.status as ReservationStatus]}</span>
                <span className={styles.discreto}>llega hacia el {formatShortDate(r.expectedOn)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.discreto}>Para cancelar una reserva, usa el enlace del correo que te mandamos al hacerla.</p>
      </section>
    </>
  );
}
