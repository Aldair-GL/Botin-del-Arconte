import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { getCategoryTree } from "@/server/services/catalog";
import { AccountLink } from "./AccountLink";
import { CartLink } from "./CartLink";
import styles from "./Header.module.css";

export async function Header() {
  const categories = await getCategoryTree();

  return (
    <header className={styles.cabecera}>
      <div className={styles.fila}>
        <Link href="/" className={styles.marca}>
          <Sello />
          <span>
            El Botín <em>del</em> Arconte
          </span>
        </Link>

        <Form action="/tienda" role="search" className={styles.buscador}>
          <label htmlFor="buscar" className="visualmente-oculto">
            Buscar en la tienda
          </label>
          <input id="buscar" name="q" type="search" placeholder="Busca una carta, un dado, una croqueta…" maxLength={80} />
          <button type="submit">Buscar</button>
        </Form>

        <div className={styles.acciones}>
          <Suspense
            fallback={
              <Link href="/cuenta" className={styles.cuenta}>
                Cuenta
              </Link>
            }
          >
            <AccountLink className={styles.cuenta} />
          </Suspense>
          <Suspense
            fallback={
              <Link href="/carrito" className={styles.carrito}>
                Carrito
              </Link>
            }
          >
            <CartLink className={styles.carrito} />
          </Suspense>
        </div>
      </div>

      <nav aria-label="Secciones" className={styles.pestanas}>
        <ul role="list">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/tienda/${c.slug}`}>{c.name}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

function Sello() {
  return (
    <svg className={styles.sello} viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 2c4 1 6 4 10 4s6 4 6 8-2 6-1 10-2 8-6 9-6 5-9 5-6-3-10-4-5-5-6-9 1-6 0-10 3-8 7-9 5-4 9-4z"
        fill="var(--sello)"
      />
      <path d="M13 28 20 11l7 17M15.5 22h9" stroke="var(--papel-alto)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
