import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/layout/Pagina.module.css";

export const metadata: Metadata = {
  title: "Aviso legal, privacidad y cookies",
  description:
    "Quién está detrás de la tienda, qué datos guardamos, para qué y qué cookies usamos.",
};

// Las cookies que pone la tienda de verdad: si se añade una, va aquí también.
const COOKIES: [string, string, string][] = [
  [
    "botin_carrito",
    "Recordar lo que llevas en el carrito, aunque no tengas cuenta.",
    "30 días",
  ],
  [
    "botin_sesion",
    "Mantener tu sesión abierta si entras con tu cuenta.",
    "Hasta que cierras sesión (máx. 30 días)",
  ],
  [
    "botin_admin",
    "Sesión del panel de administración. Solo la tiene el personal.",
    "8 horas",
  ],
];

export default function LegalPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <header className={styles.cabecera}>
        <p className={styles.antetitulo}>Lo legal</p>
        <h1>Aviso legal, privacidad y cookies</h1>
        <p className={styles.entradilla}>
          Escrito para que se entienda. Esta tienda es una demostración y no
          vende nada, pero los datos que dejas en ella se tratan como si fuera
          de verdad.
        </p>
        <ul role="list" className={styles.indice}>
          <li>
            <a href="#aviso-legal">Aviso legal</a>
          </li>
          <li>
            <a href="#condiciones">Condiciones de venta</a>
          </li>
          <li>
            <a href="#privacidad">Privacidad</a>
          </li>
          <li>
            <a href="#cookies">Cookies</a>
          </li>
        </ul>
      </header>

      <div className={styles.texto}>
        <section id="aviso-legal" className={styles.seccion}>
          <h2>Aviso legal</h2>
          <p>
            El Botín del Arconte es un proyecto de portafolio: una tienda
            ficticia hecha para enseñar cómo se construye una tienda online
            completa. No hay empresa detrás, no se vende nada y no se cobra
            nada. Los productos, personajes, universos, tiendas y direcciones
            son inventados; cualquier parecido con algo real es casualidad.
          </p>
          <p>
            En una tienda real, aquí aparecerían la razón social, el NIF, el
            domicilio, el correo de contacto y los datos de inscripción en el
            Registro Mercantil, como pide la Ley 34/2002 de servicios de la
            sociedad de la información (LSSI).
          </p>
          <p>
            Las fotografías de ambiente tienen licencia libre y sus autores
            están en los{" "}
            <a href="https://github.com/Aldair-GL/botin-del-arconte/blob/main/docs/creditos-fotos.md">
              créditos
            </a>
            . Las ilustraciones de producto se generan en el propio servidor.
          </p>
        </section>

        <section id="condiciones" className={styles.seccion}>
          <h2>Condiciones de venta</h2>
          <p>
            Los precios incluyen IVA. El envío, los plazos, el derecho de
            desistimiento (30 días) y las devoluciones están explicados en{" "}
            <Link href="/ayuda">la página de ayuda</Link>.
          </p>
          <p>
            <strong>En esta demostración el pago es simulado:</strong> la caja
            nunca pide datos de tarjeta y ningún pedido genera un cobro ni un
            envío real.
          </p>
        </section>

        <section id="privacidad" className={styles.seccion}>
          <h2>Privacidad</h2>
          <h3>Qué datos guardamos y para qué</h3>
          <ul>
            <li>
              <strong>Al hacer un pedido o una reserva:</strong> nombre, correo
              y dirección de envío, para poder gestionarlo y avisarte. Se
              conservan lo que obliga la normativa fiscal en una tienda real.
            </li>
            <li>
              <strong>Si te haces una cuenta:</strong> tu correo, tu contraseña
              (guardada como hash Argon2id, nunca en claro), tus direcciones y
              tu lista de deseos.
            </li>
            <li>
              <strong>Si te apuntas al boletín:</strong> tu correo y las
              secciones que te interesan, solo después de que confirmes desde el
              enlace que te mandamos. Puedes darte de baja con un clic desde
              cualquier correo.
            </li>
            <li>
              <strong>Si usas el asistente:</strong> la conversación, para
              mejorarlo. Antes de mandarla al proveedor de IA, los correos se
              sustituyen por marcadores; el proveedor nunca los ve.
            </li>
          </ul>
          <h3>Lo que no hacemos</h3>
          <ul>
            <li>No vendemos ni cedemos datos a nadie.</li>
            <li>
              No usamos analítica de terceros, píxeles de publicidad ni
              rastreadores.
            </li>
            <li>
              Para frenar abusos guardamos la IP de algunos formularios, pero
              como hash con sal: no se puede saber cuál era.
            </li>
          </ul>
          <h3>Tus derechos</h3>
          <p>
            Puedes pedir ver, corregir, llevarte o borrar tus datos en cualquier
            momento, como recoge el RGPD. En una tienda real se haría
            escribiendo al correo de contacto; aquí puedes borrar tus
            direcciones desde tu cuenta y darte de baja del boletín tú mismo.
          </p>
        </section>

        <section id="cookies" className={styles.seccion}>
          <h2>Cookies</h2>
          <p>
            Solo usamos cookies <strong>técnicas</strong>, las imprescindibles
            para que la tienda funcione. No hay cookies de analítica ni de
            publicidad, y por eso no verás un banner pidiéndote permiso.
          </p>
          <div className={styles.tablaCaja}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th scope="col">Cookie</th>
                  <th scope="col">Para qué sirve</th>
                  <th scope="col">Duración</th>
                </tr>
              </thead>
              <tbody>
                {COOKIES.map(([nombre, para, dura]) => (
                  <tr key={nombre}>
                    <td>
                      <code>{nombre}</code>
                    </td>
                    <td>{para}</td>
                    <td>{dura}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
