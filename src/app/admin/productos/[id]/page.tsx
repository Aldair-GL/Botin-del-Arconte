import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { priceAction, productStatusAction } from "@/actions/admin";
import { AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { PRODUCT_STATUS_LABEL } from "@/components/admin/labels";
import { requireAdmin } from "@/server/auth/admin";
import { findProductForAdmin } from "@/server/repositories/admin";

export const metadata: Metadata = { title: "Producto" };

const euros = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(2).replace(".", ","));

export default function AdminProductoPage(props: PageProps<"/admin/productos/[id]">) {
  return (
    <AdminShell current="/admin/productos" title="Producto">
      <Suspense fallback={<p>Buscando la ficha…</p>}>
        <Contenido {...props} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/admin/productos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) notFound();
  const p = await findProductForAdmin(n);
  if (!p) notFound();
  const here = `/admin/productos/${p.id}`;

  return (
    <>
      <AdminNotice ok={sp.ok} error={sp.error} />
      <h2>{p.name}</h2>
      {p.status === "active" && (
        <p>
          <Link href={`/producto/${p.slug}`}>Ver la ficha en la tienda</Link>
        </p>
      )}

      <section className={styles.bloque} aria-labelledby="p-estado">
        <h3 id="p-estado">Estado</h3>
        <form action={productStatusAction} className={styles.mini}>
          <input type="hidden" name="productId" value={p.id} />
          <input type="hidden" name="back" value={here} />
          <label htmlFor="status">Se muestra como</label>
          <select id="status" name="status" defaultValue={p.status}>
            {Object.entries(PRODUCT_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit" className={styles.boton}>
            Guardar
          </button>
        </form>
        <p className={styles.discreto}>Borrador y retirado desaparecen del catálogo; los pedidos viejos no se tocan.</p>
      </section>

      <section className={styles.bloque} aria-labelledby="p-precios">
        <h3 id="p-precios">Precios</h3>
        <p className={styles.discreto}>
          «Antes» es opcional: si lo pones, la tienda lo enseña tachado. Cambiar el precio no afecta
          a pedidos ya hechos.
        </p>
        <div className={styles.tablaCaja}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th scope="col">Variante</th>
                <th scope="col">Precio y antes (€)</th>
              </tr>
            </thead>
            <tbody>
              {p.variants.map((v) => (
                <tr key={v.id}>
                  <th scope="row">
                    {v.label ?? "Única"}
                    <br />
                    <span className={styles.discreto}>
                      {v.sku}
                      {!v.active && " · desactivada"}
                    </span>
                  </th>
                  <td>
                    <form action={priceAction} className={styles.mini}>
                      <input type="hidden" name="variantId" value={v.id} />
                      <input type="hidden" name="back" value={here} />
                      <input name="price" inputMode="decimal" defaultValue={euros(v.priceCents)} required aria-label={`Precio de ${v.sku}`} />
                      <input name="compareAt" inputMode="decimal" defaultValue={euros(v.compareAtCents)} placeholder="Antes" aria-label={`Precio anterior de ${v.sku}`} />
                      <button type="submit" className={styles.botonSuave}>
                        Guardar
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p>
        <Link href="/admin/productos">← Todos los productos</Link>
      </p>
    </>
  );
}
