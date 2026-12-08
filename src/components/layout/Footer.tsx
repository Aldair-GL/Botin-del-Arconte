import Link from "next/link";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import styles from "./Footer.module.css";

const COLUMNAS: { titulo: string; enlaces: [string, string][] }[] = [
  {
    titulo: "Tienda",
    enlaces: [
      ["/tienda", "Todo el catálogo"],
      ["/tienda?orden=novedades", "Novedades"],
      ["/tienda?disp=reserva", "Lo que viene de camino"],
      ["/boletin", "El boletín"],
    ],
  },
  {
    titulo: "Ayuda",
    enlaces: [
      ["/pedido", "Seguir un pedido"],
      ["/ayuda#envios", "Envíos"],
      ["/ayuda#devoluciones", "Devoluciones"],
      ["/ayuda#preguntas", "Preguntas frecuentes"],
    ],
  },
  {
    titulo: "La casa",
    enlaces: [
      ["/tiendas", "Quiénes somos"],
      ["/tiendas", "Tiendas y horarios"],
      ["/cuenta", "Mi cuenta"],
      ["/ayuda#contacto", "Contacto"],
    ],
  },
];

export function Footer() {
  return (
    <footer className={styles.pie}>
      <div className={styles.dentro}>
        <div className={styles.marca}>
          <p className={styles.firma}>
            El Botín del Arconte abre de madrugada y cierra cuando se acaba el café.
          </p>
          <ul role="list" className={styles.ventajas}>
            <li>Envío gratis desde 50 €</li>
            <li>30 días para devolver</li>
            <li>Reservas sin pagar nada</li>
          </ul>
        </div>

        <nav aria-label="Pie de página" className={styles.columnas}>
          {COLUMNAS.map((col) => (
            <div key={col.titulo}>
              <h2 className={styles.titulo}>{col.titulo}</h2>
              <ul role="list" className={styles.enlaces}>
                {col.enlaces.map(([href, texto]) => (
                  <li key={texto}>
                    <Link href={href}>{texto}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <section className={styles.boletin} aria-labelledby="pie-boletin">
          <h2 id="pie-boletin">Boletín: poco y sin relleno</h2>
          <p>Te escribimos cuando llega algo gordo o vuelve lo que se agotó.</p>
          <NewsletterForm />
        </section>

        <div className={styles.legal}>
          <p>
            © El Botín del Arconte · Proyecto de demostración: no se vende
            ni se cobra nada, y los productos, personajes y universos son inventados.
          </p>
          <ul role="list">
            <li>
              <Link href="/legal#aviso-legal">Aviso legal</Link>
            </li>
            <li>
              <Link href="/legal#privacidad">Privacidad</Link>
            </li>
            <li>
              <Link href="/legal#cookies">Cookies</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
