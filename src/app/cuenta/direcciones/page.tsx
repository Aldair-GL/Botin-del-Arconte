import type { Metadata } from "next";
import { Suspense } from "react";
import { addAddressAction, defaultAddressAction, deleteAddressAction } from "@/actions/accounts";
import { AccountTabs } from "@/components/account/AccountTabs";
import styles from "@/components/account/Account.module.css";
import { FieldForm } from "@/components/account/FieldForm";
import { requireCustomer } from "@/server/auth/session";
import * as repo from "@/server/repositories/accounts";

export const metadata: Metadata = { title: "Mis direcciones", robots: { index: false } };

export default function DireccionesPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Mi cuenta</h1>
      <AccountTabs current="/cuenta/direcciones" />
      <Suspense fallback={<p className={styles.intro}>Abriendo la agenda…</p>}>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  const customer = await requireCustomer("/cuenta/direcciones");
  const list = await repo.listAddresses(customer.id);

  return (
    <>
      <section className={styles.bloque} aria-labelledby="dir-lista">
        <h2 id="dir-lista">Direcciones guardadas</h2>
        {list.length === 0 ? (
          <p className={styles.discreto}>Ninguna. La principal se rellena sola en la caja.</p>
        ) : (
          <ul role="list" className={styles.lista}>
            {list.map((a) => (
              <li key={a.id}>
                <span>
                  <strong>{a.label}</strong> {a.isDefault && <span className={styles.sello}>principal</span>}
                  <br />
                  <span className={styles.discreto}>
                    {a.fullName}, {[a.line1, a.line2].filter(Boolean).join(", ")}, {a.postalCode} {a.city} ({a.province})
                  </span>
                </span>
                <span className={styles.enlaces}>
                  {!a.isDefault && (
                    <form action={defaultAddressAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" className={styles.linkBoton}>
                        Hacer principal
                      </button>
                    </form>
                  )}
                  <form action={deleteAddressAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className={styles.linkBoton} aria-label={`Borrar la dirección ${a.label}`}>
                      Borrar
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {list.length < repo.MAX_ADDRESSES && (
        <section className={styles.bloque} aria-labelledby="dir-nueva">
          <h2 id="dir-nueva">Añadir una</h2>
          <FieldForm
            action={addAddressAction}
            initial={{ label: list.length === 0 ? "Casa" : "", fullName: customer.name }}
            fields={[
              { name: "label", label: "Nombre (Casa, Trabajo…)" },
              { name: "fullName", label: "Nombre y apellidos", autoComplete: "name" },
              { name: "line1", label: "Dirección", autoComplete: "address-line1" },
              { name: "line2", label: "Piso, puerta… (opcional)", autoComplete: "address-line2", optional: true },
              { name: "postalCode", label: "Código postal", autoComplete: "postal-code", inputMode: "numeric" },
              { name: "city", label: "Localidad", autoComplete: "address-level2" },
              { name: "province", label: "Provincia", autoComplete: "address-level1" },
            ]}
            submit="Guardar dirección"
            pending="Guardando…"
          />
        </section>
      )}
    </>
  );
}
