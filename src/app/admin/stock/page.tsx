import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { receiveShipmentAction, setStockAction } from "@/actions/admin";
import { AdminNotice, AdminShell, Pager, pageFrom } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { formatShortDate } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { listStock, PAGE, sellingLocations } from "@/server/repositories/admin";
import { MAX_STOCK } from "@/server/services/admin";

export const metadata: Metadata = { title: "Stock" };

export default function AdminStockPage(props: PageProps<"/admin/stock">) {
  return (
    <AdminShell current="/admin/stock" title="Stock por sitio">
      <Suspense fallback={<p>Contando cajas…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/stock">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const page = pageFrom(sp.pagina);
  const [places, { variants, levels, shipments }] = await Promise.all([sellingLocations(), listStock(q, page)]);
  const link = (p: number) => `/admin/stock?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`;
  const here = link(page);
  const qty = (variantId: number, locationId: number) =>
    levels.find((l) => l.variantId === variantId && l.locationId === locationId)?.quantity ?? 0;

  return (
    <>
      <AdminNotice ok={sp.ok} error={sp.error} />
      <form role="search" className={styles.filtros}>
        <label htmlFor="q">Buscar por nombre o SKU</label>
        <input id="q" name="q" defaultValue={q} maxLength={60} />
        <button type="submit" className={styles.botonSuave}>
          Buscar
        </button>
      </form>
      <p className={styles.discreto}>
        Primero lo que menos tiene. «Apartado» son reservas abiertas que esperan un envío.
      </p>
      {variants.length === 0 ? (
        <p>Nada coincide con «{q}».</p>
      ) : (
        <div className={styles.tablaCaja}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th scope="col">Variante</th>
                {places.map((l) => (
                  <th key={l.id} scope="col">
                    {l.name}
                  </th>
                ))}
                <th scope="col">De camino</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => {
                const incoming = shipments.filter((s) => s.variantId === v.variantId);
                return (
                  <tr key={v.variantId}>
                    <th scope="row">
                      <Link href={`/producto/${v.productSlug}`}>{v.productName}</Link>
                      {v.label && <span className={styles.discreto}> · {v.label}</span>}
                      <br />
                      <span className={styles.discreto}>
                        {v.sku} · en tienda {v.onHand}
                        {v.reserved > 0 && ` · apartado ${v.reserved}`}
                      </span>
                    </th>
                    {places.map((l) => (
                      <td key={l.id}>
                        <form action={setStockAction} className={styles.mini}>
                          <input type="hidden" name="variantId" value={v.variantId} />
                          <input type="hidden" name="locationId" value={l.id} />
                          <input type="hidden" name="back" value={here} />
                          <input
                            name="quantity"
                            type="number"
                            min={0}
                            max={MAX_STOCK}
                            defaultValue={qty(v.variantId, l.id)}
                            aria-label={`Unidades de ${v.sku} en ${l.name}`}
                          />
                          <button type="submit" className={styles.botonSuave}>
                            Guardar
                          </button>
                        </form>
                      </td>
                    ))}
                    <td>
                      {incoming.length === 0 ? (
                        <span className={styles.discreto}>—</span>
                      ) : (
                        incoming.map((s) => (
                          <form key={s.id} action={receiveShipmentAction} className={styles.mini}>
                            <input type="hidden" name="shipmentId" value={s.id} />
                            <input type="hidden" name="back" value={here} />
                            <span>
                              {s.quantity} de {s.fromName}, {formatShortDate(s.expectedOn)}
                            </span>
                            <button type="submit" className={styles.botonSuave}>
                              Recibido
                            </button>
                          </form>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={variants[0]?.total ?? 0} perPage={PAGE} href={link} />
    </>
  );
}
