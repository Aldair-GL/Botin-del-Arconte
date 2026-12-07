import Link from "next/link";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.pie}>
      <div className={styles.dentro}>
        <p className={styles.firma}>
          El Botín del Arconte abre de madrugada y cierra cuando se acaba el café.
        </p>

        <nav aria-label="Pie de página">
          <ul role="list" className={styles.enlaces}>
            <li>
              <Link href="/tienda">Todo el catálogo</Link>
            </li>
            <li>
              <Link href="/tienda?disp=reserva">Lo que viene de camino</Link>
            </li>
            <li>
              <Link href="/pedido">Seguir un pedido</Link>
            </li>
            <li>
              <Link href="/boletin">El boletín</Link>
            </li>
          </ul>
        </nav>

        <section className={styles.boletin} aria-labelledby="pie-boletin">
          <h2 id="pie-boletin">Boletín: poco y sin relleno</h2>
          <NewsletterForm />
        </section>

        <p className={styles.aviso}>
          Proyecto de demostración hecho para un portafolio. No se vende nada, no se cobra nada y
          todos los productos, personajes y universos son inventados.
        </p>
      </div>
    </footer>
  );
}
