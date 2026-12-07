import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { toggleWishAction } from "@/actions/accounts";
import { AccountTabs } from "@/components/account/AccountTabs";
import styles from "@/components/account/Account.module.css";
import { formatPrice } from "@/lib/format";
import { requireCustomer } from "@/server/auth/session";
import * as repo from "@/server/repositories/accounts";

export const metadata: Metadata = { title: "Lista de deseos", robots: { index: false } };

export default function DeseosPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Mi cuenta</h1>
      <AccountTabs current="/cuenta/deseos" />
      <Suspense fallback={<p className={styles.intro}>Desenrollando la lista…</p>}>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  const customer = await requireCustomer("/cuenta/deseos");
  const wishes = await repo.listWishes(customer.id);

  if (wishes.length === 0) {
    return (
      <p className={styles.discreto}>
        Vacía. En cada ficha hay un botón «Guardar en mi lista». <Link href="/tienda">Ir a curiosear</Link>
      </p>
    );
  }

  return (
    <ul role="list" className={styles.deseos}>
      {wishes.map((w) => (
        <li key={w.productId}>
          <Link href={`/producto/${w.slug}`}>
            {w.cover && <Image src={w.cover} alt="" width={180} height={225} unoptimized />}
            <span>{w.name}</span>
            {w.fromCents !== null && <span className="precio">desde {formatPrice(w.fromCents)}</span>}
          </Link>
          <form action={toggleWishAction}>
            <input type="hidden" name="slug" value={w.slug} />
            <input type="hidden" name="back" value="/cuenta/deseos" />
            <button type="submit" className={styles.linkBoton} aria-label={`Quitar ${w.name} de la lista`}>
              Quitar
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
