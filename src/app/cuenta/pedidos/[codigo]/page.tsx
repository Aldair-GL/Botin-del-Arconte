import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelMyOrderAction } from "@/actions/accounts";
import { AccountTabs } from "@/components/account/AccountTabs";
import styles from "@/components/account/Account.module.css";
import orderStyles from "@/components/order/Order.module.css";
import { OrderDetail } from "@/components/order/OrderDetail";
import { requireCustomer } from "@/server/auth/session";
import { getCustomerOrder } from "@/server/services/orders";

export const metadata: Metadata = { title: "Pedido", robots: { index: false } };

const ERRORES: Record<string, string> = {
  not_allowed: "Este pedido ya ha salido del desván y no se puede cancelar.",
  rate_limited: "Demasiados intentos seguidos. Espera un poco.",
};

export default function MiPedidoPage(props: PageProps<"/cuenta/pedidos/[codigo]">) {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Mi cuenta</h1>
      <AccountTabs current="/cuenta/pedidos" />
      <Suspense fallback={<p className={styles.intro}>Buscando el pedido…</p>}>
        <Contenido {...props} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/cuenta/pedidos/[codigo]">) {
  const { codigo } = await params;
  const customer = await requireCustomer(`/cuenta/pedidos/${codigo}`);
  const sp = await searchParams;
  const order = await getCustomerOrder(customer.id, codigo);
  if (!order) notFound();

  return (
    <>
      {sp.cancelado === "1" && (
        <p className={styles.aviso} role="status">
          Pedido cancelado. Las unidades han vuelto a la estantería.
        </p>
      )}
      {typeof sp.error === "string" && (
        <p className={styles.aviso} data-tipo="error" role="alert">
          {ERRORES[sp.error] ?? "Algo ha fallado. Inténtalo de nuevo."}
        </p>
      )}
      <OrderDetail order={order}>
        {order.canCancel && (
          <details className={orderStyles.cancelar}>
            <summary>Cancelar el pedido</summary>
            <form action={cancelMyOrderAction}>
              <input type="hidden" name="code" value={order.code} />
              <p>Se anula entero y las unidades vuelven a la tienda. No hay vuelta atrás.</p>
              <button type="submit" className={orderStyles.boton}>
                Sí, cancelar {order.code}
              </button>
            </form>
          </details>
        )}
      </OrderDetail>
      <p>
        <Link href="/cuenta/pedidos">Volver a mis pedidos</Link>
      </p>
    </>
  );
}
