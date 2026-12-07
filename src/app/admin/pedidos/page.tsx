import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell, Pager, pageFrom } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { formatDateTime, formatPrice } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { listOrders, PAGE } from "@/server/repositories/admin";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/server/services/order-status";

export const metadata: Metadata = { title: "Pedidos" };

const STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];

export default function AdminPedidosPage(props: PageProps<"/admin/pedidos">) {
  return (
    <AdminShell current="/admin/pedidos" title="Pedidos">
      <Suspense fallback={<p>Abriendo el libro…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/pedidos">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.includes(sp.estado as OrderStatus) ? (sp.estado as OrderStatus) : null;
  const page = pageFrom(sp.pagina);
  const rows = await listOrders(status, page);
  const link = (s: OrderStatus | null, p = 1) => `/admin/pedidos?${new URLSearchParams({ ...(s ? { estado: s } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`;

  return (
    <>
      <nav aria-label="Filtrar por estado" className={styles.filtros}>
        <Link href="/admin/pedidos" aria-current={status === null ? "true" : undefined}>
          Todos
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} href={link(s)} aria-current={status === s ? "true" : undefined}>
            {ORDER_STATUS_LABEL[s]}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p>No hay pedidos {status ? `en «${ORDER_STATUS_LABEL[status]}»` : "todavía"}.</p>
      ) : (
        <div className={styles.tablaCaja}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Fecha</th>
                <th scope="col">Cliente</th>
                <th scope="col">Estado</th>
                <th scope="col" className={styles.num}>Uds.</th>
                <th scope="col" className={styles.num}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.code}>
                  <td>
                    <Link href={`/admin/pedidos/${o.code}`} className={styles.codigo}>
                      {o.code}
                    </Link>
                  </td>
                  <td>{formatDateTime(o.createdAt)}</td>
                  <td>
                    {o.fullName}
                    <br />
                    <span className={styles.discreto}>{o.email}</span>
                  </td>
                  <td>
                    <span className={styles.estado}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span>
                  </td>
                  <td className={styles.num}>{o.units}</td>
                  <td className={styles.num}>{formatPrice(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={rows[0]?.total ?? 0} perPage={PAGE} href={(p) => link(status, p)} />
    </>
  );
}
