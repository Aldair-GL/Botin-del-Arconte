import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/layout/Pagina.module.css";
import { formatPrice } from "@/lib/format";
import { FREE_SHIPPING_FROM_CENTS, SHIPPING_CENTS } from "@/server/services/pricing";

export const metadata: Metadata = {
  title: "Envíos, devoluciones y ayuda",
  description:
    "Cuánto cuesta el envío, cuándo llega, cómo devolver algo, cómo funcionan las reservas y las preguntas que más nos hacen.",
};

const PREGUNTAS: [string, string][] = [
  [
    "¿Necesito una cuenta para comprar?",
    "No. Puedes comprar como invitado y seguir el pedido con el enlace que te llega por correo. Si más adelante te haces una cuenta con el mismo correo, tus pedidos se juntan solos.",
  ],
  [
    "¿Los sobres y cajas vienen precintados?",
    "Siempre. No abrimos ni pesamos sobres, y las cajas salen con el precinto de la editorial. Si te llega algo abierto, escríbenos con una foto y lo cambiamos.",
  ],
  [
    "¿Qué pasa si reservo algo que todavía no ha salido?",
    "No pagas nada hasta que llega. Cuando entra el envío apartamos las unidades por orden de reserva y te avisamos para que pases a recogerlo. Puedes anular la reserva cuando quieras desde el enlace del correo.",
  ],
  [
    "¿Puedo cambiar la dirección de un pedido?",
    "Mientras no haya salido, sí: cancélalo desde el enlace del pedido y hazlo de nuevo, o escríbenos y lo cambiamos nosotros.",
  ],
  [
    "¿Hacéis envíos fuera de España?",
    "De momento solo a la península y Baleares. Canarias, Ceuta, Melilla y el resto de Europa están en camino.",
  ],
  [
    "Una figura ha llegado rota, ¿qué hago?",
    "Haz una foto de la caja y de la figura antes de tirar nada y escríbenos en las 48 horas siguientes. Te mandamos otra sin coste o te devolvemos el dinero, lo que prefieras.",
  ],
];

export default function AyudaPage() {
  const envio = formatPrice(SHIPPING_CENTS);
  const gratis = formatPrice(FREE_SHIPPING_FROM_CENTS);

  return (
    <main id="contenido" className={styles.pagina} data-seccion="accesorios">
      <header className={styles.cabecera}>
        <p className={styles.antetitulo}>Ayuda</p>
        <h1>Envíos, devoluciones y todo lo demás</h1>
        <p className={styles.entradilla}>
          Lo que necesitas saber antes y después de comprar, sin letra pequeña. Si algo no está
          aquí, pregunta al asistente de la esquina o escríbenos.
        </p>
        <ul role="list" className={styles.indice}>
          <li>
            <a href="#envios">Envíos</a>
          </li>
          <li>
            <a href="#recogida">Recogida en tienda</a>
          </li>
          <li>
            <a href="#devoluciones">Devoluciones</a>
          </li>
          <li>
            <a href="#pago">Pago</a>
          </li>
          <li>
            <a href="#reservas">Reservas</a>
          </li>
          <li>
            <a href="#preguntas">Preguntas frecuentes</a>
          </li>
          <li>
            <a href="#contacto">Contacto</a>
          </li>
        </ul>
      </header>

      <div className={styles.cifras}>
        <div className={styles.cifra}>
          <b>{envio}</b>
          <span>envío a domicilio en 24-72 h</span>
        </div>
        <div className={styles.cifra}>
          <b>Gratis</b>
          <span>a partir de {gratis} de compra</span>
        </div>
        <div className={styles.cifra}>
          <b>30 días</b>
          <span>para devolver lo que no te convenza</span>
        </div>
        <div className={styles.cifra}>
          <b>0 €</b>
          <span>por reservar lo que aún no ha llegado</span>
        </div>
      </div>

      <div className={styles.columnas}>
        <div className={styles.texto}>
          <section id="envios" className={styles.seccion}>
            <h2>Envíos</h2>
            <p>
              Enviamos a la península y Baleares por mensajería. El envío cuesta <strong>{envio}</strong>{" "}
              y es <strong>gratis a partir de {gratis}</strong>. Lo que pides antes de las 14:00 en
              días laborables sale ese mismo día desde el almacén del puerto, y suele llegar en 24-72
              horas.
            </p>
            <p>
              Cada pedido tiene un código (BA-…) y un enlace privado que te llega por correo. Desde
              ahí ves en qué punto está y, mientras no haya salido, puedes cancelarlo tú mismo.
            </p>
            <p>
              Las cartas sueltas viajan en funda y toploader, y las figuras con su caja dentro de otra
              caja. No reutilizamos cajas de figuras para nada.
            </p>
          </section>

          <section id="recogida" className={styles.seccion}>
            <h2>Recogida en tienda</h2>
            <p>
              Las reservas se recogen en el{" "}
              <Link href="/tiendas">Mostrador del desván o en la Botica del Dado</Link>: cuando llega
              lo que reservaste te avisamos, te lo apartamos y lo pagas al recogerlo, sin gastos de
              envío.
            </p>
          </section>

          <section id="devoluciones" className={styles.seccion}>
            <h2>Devoluciones</h2>
            <p>
              Tienes <strong>30 días</strong> desde que lo recibes para devolver cualquier cosa que
              esté sin usar y en su estado original. Te devolvemos el importe completo por el mismo
              medio de pago en cuanto nos llega.
            </p>
            <ul>
              <li>Los sobres, cajas de sobres y mazos solo se aceptan si siguen precintados.</li>
              <li>Si el producto llega defectuoso o no es lo que pediste, la devolución la pagamos nosotros.</li>
              <li>Si simplemente has cambiado de idea, el envío de vuelta corre de tu cuenta.</li>
            </ul>
          </section>

          <section id="pago" className={styles.seccion}>
            <h2>Pago</h2>
            <p>
              En una tienda real aquí irían tarjeta, Bizum y PayPal a través de una pasarela segura.{" "}
              <strong>En esta demostración no se cobra nada</strong>: la caja simula el pago y nunca
              pide datos de tarjeta.
            </p>
          </section>

          <section id="reservas" className={styles.seccion}>
            <h2>Reservas</h2>
            <p>
              Lo que está agotado pero viene de camino, y lo que todavía no ha salido, se puede
              reservar sin pagar nada. Cuando llega el envío se reparte por orden de reserva y te
              avisamos por correo: te lo guardamos en tienda y lo pagas al recogerlo.
            </p>
            <p>
              <Link href="/tienda?disp=reserva">Ver lo que se puede reservar ahora</Link>
            </p>
          </section>

          <section id="preguntas" className={styles.seccion}>
            <h2>Preguntas frecuentes</h2>
            <div className={styles.preguntas}>
              {PREGUNTAS.map(([pregunta, respuesta]) => (
                <details key={pregunta}>
                  <summary>{pregunta}</summary>
                  <p>{respuesta}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <aside className={styles.lateral}>
          <section id="contacto" className={`${styles.tarjeta} ${styles.seccion}`}>
            <h2>Contacto</h2>
            <p>
              Contestamos de lunes a sábado, normalmente en el día. Para algo de un pedido, ten a
              mano su código.
            </p>
            <p>
              <strong>Correo:</strong> hola@botin-del-arconte.example
              <br />
              <strong>Teléfono:</strong> 900 000 000 (de 11:00 a 20:00)
            </p>
            <p>(Los datos de contacto son de ejemplo: esta tienda es una demostración.)</p>
          </section>
          <div className={styles.tarjeta}>
            <h2>¿Buscas un pedido?</h2>
            <p>Con el código y tu correo puedes ver cómo va.</p>
            <p>
              <Link href="/pedido" className="boton-hueco">
                Seguir un pedido
              </Link>
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
