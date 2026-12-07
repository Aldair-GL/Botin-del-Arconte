import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelOrderAction } from "@/actions/orders";
import { OrderDetail } from "@/components/order/OrderDetail";
import styles from "@/components/order/Order.module.css";
import { emailIsSimulated } from "@/server/services/email";
import { getOrderByToken } from "@/server/services/orders";

// El enlace lleva el token: que no se indexe ni se filtre por el Referer.
export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const ERRORES: Record<string, string> = {
  not_allowed: "Este pedido ya ha salido del desván y no se puede cancelar.",
  rate_limited: "Demasiados intentos seguidos. Espera un poco.",
  not_found: "No encontramos ese pedido.",
};

export default function PedidoPage(props: PageProps<"/pedido/[token]">) {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Tu pedido</h1>
      <Suspense fallback={<p className={styles.intro}>Buscando el pedido en el libro de cuentas…</p>}>
        <Contenido {...props} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/pedido/[token]">) {
  const { token } = await params;
  const sp = await searchParams;
  const order = await getOrderByToken(token);
  if (!order) notFound();

  const error = typeof sp.error === "string" ? (ERRORES[sp.error] ?? "Algo ha fallado. Inténtalo de nuevo.") : null;

  return (
    <>
      {sp.nuevo === "1" && (
        <div className={styles.aviso} role="status">
          <p>
            <strong>¡Hecho!</strong> El pedido queda registrado. Guarda este enlace: es la llave para
            ver cómo va y cancelarlo.
          </p>
          {emailIsSimulated() && (
            <p>En esta demo el correo de confirmación no se envía de verdad, solo se apunta.</p>
          )}
        </div>
      )}
      {sp.cancelado === "1" && (
        <p className={styles.aviso} role="status">
          Pedido cancelado. Las unidades han vuelto a la estantería.
        </p>
      )}
      {error && (
        <p className={styles.aviso} data-tipo="error" role="alert">
          {error}
        </p>
      )}

      <OrderDetail order={order}>
        {order.canCancel && (
          <details className={styles.cancelar}>
            <summary>Cancelar el pedido</summary>
            <form action={cancelOrderAction}>
              <input type="hidden" name="token" value={token} />
              <p>Se anula entero y las unidades vuelven a la tienda. No hay vuelta atrás.</p>
              <button type="submit" className={styles.boton}>
                Sí, cancelar {order.code}
              </button>
            </form>
          </details>
        )}
      </OrderDetail>

      <p>
        <Link href="/tienda">Seguir mirando la tienda</Link>
      </p>
    </>
  );
}
