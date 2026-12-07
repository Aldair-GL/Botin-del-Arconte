import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { reservationStatusAction } from "@/actions/admin";
import { AdminNotice, AdminShell, Pager, pageFrom } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { listReservations, PAGE } from "@/server/repositories/admin";
import { adminReservationTargets } from "@/server/services/admin";
import { RESERVATION_STATUS_LABEL, type ReservationStatus } from "@/server/services/reservation-rules";

export const metadata: Metadata = { title: "Reservas" };

const STATUSES = Object.keys(RESERVATION_STATUS_LABEL) as ReservationStatus[];

const ACCION: Partial<Record<ReservationStatus, string>> = {
  completed: "Recogida",
  cancelled: "Cancelar",
  expired: "Caducada",
};

export default function AdminReservasPage(props: PageProps<"/admin/reservas">) {
  return (
    <AdminShell current="/admin/reservas" title="Reservas">
      <Suspense fallback={<p>Repasando la lista de apartados…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/reservas">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.includes(sp.estado as ReservationStatus) ? (sp.estado as ReservationStatus) : null;
  const page = pageFrom(sp.pagina);
  const rows = await listReservations(status, page);
  const link = (s: ReservationStatus | null, p = 1) =>
    `/admin/reservas?${new URLSearchParams({ ...(s ? { estado: s } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`;
  const here = link(status, page);

  return (
    <>
      <AdminNotice ok={sp.ok} error={sp.error} />
      <p className={styles.discreto}>
        Las reservas pasan solas a «lista para recoger» cuando se marca como recibido el envío que
        las cubre (en Stock). Aquí se cierran.
      </p>
      <nav aria-label="Filtrar por estado" className={styles.filtros}>
        <Link href="/admin/reservas" aria-current={status === null ? "true" : undefined}>
          Todas
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} href={link(s)} aria-current={status === s ? "true" : undefined}>
            {RESERVATION_STATUS_LABEL[s]}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p>No hay reservas {status ? `en «${RESERVATION_STATUS_LABEL[status]}»` : "todavía"}.</p>
      ) : (
        <div className={styles.tablaCaja}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Producto</th>
                <th scope="col">Cliente</th>
                <th scope="col">Llega</th>
                <th scope="col">Estado</th>
                <th scope="col">Cerrar</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code}>
                  <td>
                    <span className={styles.codigo}>{r.code}</span>
                    <br />
                    <span className={styles.discreto}>{formatDateTime(r.createdAt)}</span>
                  </td>
                  <td>
                    {r.quantity} × {r.productName}
                    {r.variantLabel && <span className={styles.discreto}> · {r.variantLabel}</span>}
                  </td>
                  <td>
                    {r.fullName}
                    <br />
                    <span className={styles.discreto}>{r.email}</span>
                  </td>
                  <td>{formatShortDate(r.expectedOn)}</td>
                  <td>
                    <span className={styles.estado}>{RESERVATION_STATUS_LABEL[r.status]}</span>
                  </td>
                  <td>
                    <div className={styles.acciones}>
                      {adminReservationTargets(r.status).map((to) => (
                        <form key={to} action={reservationStatusAction}>
                          <input type="hidden" name="code" value={r.code} />
                          <input type="hidden" name="to" value={to} />
                          <input type="hidden" name="back" value={here} />
                          <button type="submit" className={to === "cancelled" ? `${styles.botonSuave} ${styles.peligro}` : styles.botonSuave}>
                            {ACCION[to]}
                          </button>
                        </form>
                      ))}
                    </div>
                  </td>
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
