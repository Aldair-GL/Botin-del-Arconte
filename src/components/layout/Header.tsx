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
          <span className={styles.marcaTexto}>
            El Botín <em>del Arconte</em>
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
            <li key={c.slug} data-seccion={c.slug}>
              <Link href={`/tienda/${c.slug}`}>{c.name}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

// un d20 visto de frente: el hexágono con su triángulo dentro
function Sello() {
  return (
    <svg className={styles.sello} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="sello-holo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4fa3" />
          <stop offset=".5" stopColor="#b57bff" />
          <stop offset="1" stopColor="#3dd8ff" />
        </linearGradient>
      </defs>
      <path d="M20 2.5 35.2 11.2v17.6L20 37.5 4.8 28.8V11.2z" fill="url(#sello-holo)" />
      <path
        d="M20 9.5 29.5 26h-19zM20 9.5 4.8 11.2M20 9.5l15.2 1.7M10.5 26l-5.7 2.8M29.5 26l5.7 2.8M10.5 26 20 37.5 29.5 26"
        stroke="#0d0b14"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
