import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { orderStatusAction } from "@/actions/admin";
import { AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { OrderDetail } from "@/components/order/OrderDetail";
import { requireAdmin } from "@/server/auth/admin";
import { nextStatuses, ORDER_STATUS_LABEL } from "@/server/services/order-status";
import { getOrderForAdmin } from "@/server/services/orders";

export const metadata: Metadata = { title: "Pedido" };

const ACCION: Record<string, string> = {
  preparing: "Empezar a prepararlo",
  shipped: "Marcar como enviado",
  delivered: "Marcar como entregado",
  cancelled: "Cancelar (devuelve el stock)",
};

export default function AdminPedidoPage(props: PageProps<"/admin/pedidos/[codigo]">) {
  return (
    <AdminShell current="/admin/pedidos" title="Pedido">
      <Suspense fallback={<p>Buscando el pedido…</p>}>
        <Contenido {...props} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/admin/pedidos/[codigo]">) {
  await requireAdmin();
  const { codigo } = await params;
  const sp = await searchParams;
  const order = await getOrderForAdmin(codigo);
  if (!order) notFound();
  const next = nextStatuses(order.status);

  return (
    <>
      <AdminNotice ok={sp.ok} error={sp.error} />
      <OrderDetail order={order} />
      {order.shipping && (
        <p className={styles.discreto}>Correo del cliente: {order.shipping.email}</p>
      )}
      {next.length > 0 && (
        <section className={styles.bloque} aria-labelledby="cambiar-estado">
          <h2 id="cambiar-estado">Cambiar estado</h2>
          <p className={styles.discreto}>Ahora: {ORDER_STATUS_LABEL[order.status]}. Cada cambio queda en el historial como «admin».</p>
          <div className={styles.acciones}>
            {next.map((to) => (
              <form key={to} action={orderStatusAction} className={styles.mini}>
                <input type="hidden" name="code" value={order.code} />
                <input type="hidden" name="to" value={to} />
                <input type="hidden" name="back" value={`/admin/pedidos/${order.code}`} />
                {to === "cancelled" && (
                  <input name="note" placeholder="Motivo (se manda al cliente)" maxLength={200} aria-label="Motivo de la cancelación" />
                )}
                <button type="submit" className={to === "cancelled" ? `${styles.botonSuave} ${styles.peligro}` : styles.boton}>
                  {ACCION[to]}
                </button>
              </form>
            ))}
          </div>
        </section>
      )}
      <p>
        <Link href="/admin/pedidos">← Todos los pedidos</Link>
      </p>
    </>
  );
}
