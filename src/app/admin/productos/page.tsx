import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell, Pager, pageFrom } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { PRODUCT_STATUS_LABEL } from "@/components/admin/labels";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { listProducts, PAGE } from "@/server/repositories/admin";

export const metadata: Metadata = { title: "Productos" };

export default function AdminProductosPage(props: PageProps<"/admin/productos">) {
  return (
    <AdminShell current="/admin/productos" title="Productos">
      <Suspense fallback={<p>Sacando el catálogo…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/productos">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const page = pageFrom(sp.pagina);
  const rows = await listProducts(q, page);
  const link = (p: number) => `/admin/productos?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`;

  return (
    <>
      <form role="search" className={styles.filtros}>
        <label htmlFor="q">Buscar</label>
        <input id="q" name="q" defaultValue={q} maxLength={60} />
        <button type="submit" className={styles.botonSuave}>
          Buscar
        </button>
      </form>
      {rows.length === 0 ? (
        <p>Nada coincide con «{q}».</p>
      ) : (
        <div className={styles.tablaCaja}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Estado</th>
                <th scope="col" className={styles.num}>Variantes</th>
                <th scope="col" className={styles.num}>Desde</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/productos/${p.id}`}>{p.name}</Link>
                  </td>
                  <td>{p.category}</td>
                  <td>
                    <span className={styles.estado}>{PRODUCT_STATUS_LABEL[p.status]}</span>
                  </td>
                  <td className={styles.num}>{p.variants}</td>
                  <td className={styles.num}>{p.fromCents === null ? "—" : formatPrice(p.fromCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={rows[0]?.total ?? 0} perPage={PAGE} href={link} />
    </>
  );
}
