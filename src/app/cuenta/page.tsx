import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteAccountAction, newsletterPrefAction, resendVerificationAction } from "@/actions/accounts";
import { AccountTabs } from "@/components/account/AccountTabs";
import styles from "@/components/account/Account.module.css";
import { FieldForm } from "@/components/account/FieldForm";
import { requireCustomer } from "@/server/auth/session";
import * as repo from "@/server/repositories/accounts";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const ERRORES: Record<string, string> = {
  not_found: "El enlace ha caducado o ya se usó.",
  rate_limited: "Demasiados intentos seguidos. Espera un poco.",
  unverified: "Primero confirma tu correo; después puedes apuntarte al boletín desde aquí.",
};

export default function CuentaPage(props: PageProps<"/cuenta">) {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Mi cuenta</h1>
      <AccountTabs current="/cuenta" />
      <Suspense fallback={<p className={styles.intro}>Abriendo tu ficha…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/cuenta">["searchParams"] }) {
  const customer = await requireCustomer("/cuenta");
  const sp = await searchParams;
  const newsletter = await repo.newsletterStatus(customer.email);
  const linked = linkedText(Number(sp.pedidos ?? 0), Number(sp.reservas ?? 0));

  return (
    <>
      {sp.nueva === "1" && (
        <p className={styles.aviso} role="status">
          Cuenta creada. Te hemos mandado un correo para confirmar la dirección.
        </p>
      )}
      {sp.verificada === "1" && (
        <p className={styles.aviso} role="status">
          Correo confirmado.
          {linked && ` Hemos pasado a tu cuenta ${linked} que hiciste sin cuenta.`}
        </p>
      )}
      {sp.reenviado === "1" && (
        <p className={styles.aviso} role="status">
          Te hemos mandado otro enlace. El anterior ya no sirve.
        </p>
      )}
      {sp.preferencias === "1" && (
        <p className={styles.aviso} role="status">
          Preferencias guardadas.
        </p>
      )}
      {typeof sp.error === "string" && (
        <p className={styles.aviso} data-tipo="error" role="alert">
          {ERRORES[sp.error] ?? "Algo ha fallado. Inténtalo de nuevo."}
        </p>
      )}

      <section className={styles.bloque} aria-labelledby="cuenta-datos">
        <h2 id="cuenta-datos">Tus datos</h2>
        <p>
          {customer.name} · {customer.email}{" "}
          {customer.emailVerified ? (
            <span className={styles.sello}>confirmado</span>
          ) : (
            <span className={styles.sello} style={{ color: "var(--sello)" }}>
              sin confirmar
            </span>
          )}
        </p>
        {!customer.emailVerified && (
          <form action={resendVerificationAction}>
            <p className={styles.discreto}>
              Hasta que lo confirmes, los pedidos que hiciste sin cuenta no aparecen aquí.{" "}
              <button type="submit" className={styles.linkBoton}>
                Mandarme otro enlace
              </button>
            </p>
          </form>
        )}
      </section>

      <section className={styles.bloque} aria-labelledby="cuenta-boletin">
        <h2 id="cuenta-boletin">Boletín</h2>
        <form action={newsletterPrefAction}>
          {newsletter === "confirmed" ? (
            <p>
              Estás apuntado.{" "}
              <button type="submit" name="want" value="0" className={styles.linkBoton}>
                Darme de baja
              </button>
            </p>
          ) : (
            <p>
              No estás apuntado.{" "}
              <button type="submit" name="want" value="1" className={styles.linkBoton}>
                Apuntarme
              </button>
            </p>
          )}
        </form>
      </section>

      <section className={styles.bloque} aria-labelledby="cuenta-borrar">
        <h2 id="cuenta-borrar">Borrar la cuenta</h2>
        <details>
          <summary>Quiero borrar mi cuenta</summary>
          <p className={styles.discreto}>
            Se borran tus datos, direcciones y lista de deseos, y te damos de baja del boletín. Los
            pedidos se quedan en la tienda (sin tu cuenta) porque son historial de ventas.
          </p>
          <FieldForm
            action={deleteAccountAction}
            fields={[{ name: "password", label: "Tu contraseña, para confirmar", type: "password", autoComplete: "current-password" }]}
            submit="Borrar mi cuenta para siempre"
            pending="Borrando…"
            danger
          />
        </details>
      </section>
    </>
  );
}

// "2 pedidos y 1 reserva", "1 pedido"… o null si no había nada que traer
function linkedText(orders: number, reservations: number): string | null {
  const parts = [
    orders > 0 && `${orders} ${orders === 1 ? "pedido" : "pedidos"}`,
    reservations > 0 && `${reservations} ${reservations === 1 ? "reserva" : "reservas"}`,
  ].filter(Boolean);
  return parts.length ? parts.join(" y ") : null;
}
