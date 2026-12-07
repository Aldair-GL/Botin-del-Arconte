import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelReservationAction } from "@/actions/reservations";
import styles from "@/components/order/Order.module.css";
import { formatDateTime, formatPrice, formatShortDate } from "@/lib/format";
import { emailIsSimulated } from "@/server/services/email";
import { RESERVATION_STATUS_LABEL } from "@/server/services/reservation-rules";
import { getReservationByToken } from "@/server/services/reservations";

export const metadata: Metadata = {
  title: "Tu reserva",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ERRORES: Record<string, string> = {
  not_allowed: "Esta reserva ya está cerrada y no se puede cancelar.",
  rate_limited: "Demasiados intentos seguidos. Espera un poco.",
  not_found: "No encontramos esa reserva.",
};

const DE_DONDE: Record<string, string> = {
  store: "otra tienda",
  warehouse: "el almacén",
  supplier: "el proveedor",
};

export default function ReservaPage(props: PageProps<"/reserva/[token]">) {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Tu reserva</h1>
      <Suspense fallback={<p className={styles.intro}>Buscando tu nombre en la lista de apartados…</p>}>
        <Contenido {...props} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/reserva/[token]">) {
  const { token } = await params;
  const sp = await searchParams;
  const r = await getReservationByToken(token);
  if (!r) notFound();

  const error = typeof sp.error === "string" ? (ERRORES[sp.error] ?? "Algo ha fallado. Inténtalo de nuevo.") : null;
  const closed = r.status === "cancelled" || r.status === "expired";

  return (
    <>
      {sp.nueva === "1" && (
        <div className={styles.aviso} role="status">
          <p>
            <strong>Apartada.</strong> Guarda este enlace: con él ves cómo va la reserva y puedes
            anularla.
          </p>
          {emailIsSimulated() && <p>En esta demo el correo no se envía de verdad, solo se apunta.</p>}
        </div>
      )}
      {sp.cancelada === "1" && (
        <p className={styles.aviso} role="status">
          Reserva cancelada. Las unidades vuelven a estar libres para otra persona.
        </p>
      )}
      {error && (
        <p className={styles.aviso} data-tipo="error" role="alert">
          {error}
        </p>
      )}

      <article className={styles.pedido} aria-labelledby="reserva-codigo">
        <header className={styles.cabecera}>
          <p className={styles.etiqueta}>Reserva</p>
          <h2 id="reserva-codigo" className={styles.codigo}>
            {r.code}
          </h2>
          <p>
            Estado: <strong className={closed ? styles.cancelado : undefined}>{RESERVATION_STATUS_LABEL[r.status]}</strong>
            {" · "}
            {formatDateTime(r.createdAt)}
          </p>
        </header>

        <p>
          {r.quantity} × <Link href={`/producto/${r.product.slug}`}>{r.product.name}</Link>
          {r.product.variantLabel && <span className={styles.variante}> · {r.product.variantLabel}</span>}
          {!closed && (
            <>
              {" — "}
              <span className="precio">{formatPrice(r.product.priceCents * r.quantity)}</span> cuando llegue
              (hoy no se paga nada).
            </>
          )}
        </p>

        {!closed && r.status !== "completed" && (
          <p>
            Viene de {DE_DONDE[r.origin.kind] ?? "fuera"} ({r.origin.name}) y debería estar en el
            mostrador hacia el <strong>{formatShortDate(r.expectedOn)}</strong>. Te avisaremos al
            correo cuando llegue.
          </p>
        )}

        <section aria-labelledby="reserva-historial">
          <h3 id="reserva-historial">Historial</h3>
          <ol className={styles.historial}>
            {r.events.map((e, i) => (
              <li key={i}>
                <time dateTime={new Date(e.at).toISOString()}>{formatDateTime(e.at)}</time>
                <span>
                  {RESERVATION_STATUS_LABEL[e.status]}
                  {e.note ? ` — ${e.note}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {r.canCancel && (
          <details className={styles.cancelar}>
            <summary>Cancelar la reserva</summary>
            <form action={cancelReservationAction}>
              <input type="hidden" name="token" value={token} />
              <p>Las unidades quedan libres para otra persona. No hay vuelta atrás.</p>
              <button type="submit" className={styles.boton}>
                Sí, cancelar {r.code}
              </button>
            </form>
          </details>
        )}
      </article>

      <p>
        <Link href="/tienda?disp=reserva">Ver más cosas que vienen de camino</Link>
      </p>
    </>
  );
}
