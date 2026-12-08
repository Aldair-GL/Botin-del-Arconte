import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import styles from "@/components/layout/Pagina.module.css";

export const metadata: Metadata = {
  title: "Quiénes somos y nuestras tiendas",
  description:
    "Dos tiendas, un almacén en el puerto y una mesa grande para jugar. Horarios, direcciones y las partidas de cada semana.",
};

const TIENDAS = [
  {
    nombre: "Mostrador del desván",
    foto: "/fotos/mesa.webp",
    alt: "Mesa de juego con cartas y dados",
    lema: "La tienda de siempre, con mesa grande al fondo.",
    direccion: "Calle de la Niebla, 9 (bajo)",
    horario: "Lunes a sábado, 11:00-14:00 y 17:00-23:30",
    domingo: "Cerrado, salvo torneos",
    tiene: "Cartas, juegos de mesa, rol y la mesa para jugar",
  },
  {
    nombre: "La Botica del Dado",
    foto: "/fotos/miniaturas.webp",
    alt: "Estantería con miniaturas pintadas",
    lema: "La tienda hermana: figuras, maquetas y pintura.",
    direccion: "Plaza del Faro Tres, 3",
    horario: "Martes a sábado, 12:00-21:00",
    domingo: "Cerrado",
    tiene: "Figuras, maquetas, merchandising y pinturas",
  },
];

const SEMANA: [string, string][] = [
  ["Martes", "Noche de rol: partidas de una sesión, se apunta quien llegue. 19:00"],
  ["Jueves", "Juegos de mesa nuevos: probamos lo que acaba de llegar. 18:30"],
  ["Viernes", "Torneo de cartas con premio en sobres. Inscripción 5 €. 19:30"],
  ["Sábado", "Pintura de miniaturas en la Botica, con pinceles prestados. 11:00"],
];

export default function TiendasPage() {
  return (
    <main id="contenido" className={styles.pagina} data-seccion="cartas">
      <header className={styles.cabecera}>
        <p className={styles.antetitulo}>Quiénes somos</p>
        <h1>Una tienda de barrio que abre de noche</h1>
        <p className={styles.entradilla}>
          El Botín del Arconte empezó como un mostrador en un desván, con cuatro cajas de sobres y una
          mesa donde se jugaba hasta que alguien bostezaba. Hoy son dos tiendas, un almacén en el
          puerto y la misma mesa, un poco más rayada.
        </p>
      </header>

      <div className={styles.cifras}>
        <div className={styles.cifra}>
          <b>2</b>
          <span>tiendas físicas y un almacén</span>
        </div>
        <div className={styles.cifra}>
          <b>4</b>
          <span>partidas abiertas cada semana</span>
        </div>
        <div className={styles.cifra}>
          <b>23:30</b>
          <span>hora de cierre entre semana</span>
        </div>
      </div>

      <div className={styles.tiendas}>
        {TIENDAS.map((t) => (
          <article key={t.nombre} className={styles.tienda}>
            <div className={styles.tiendaFoto}>
              <Image src={t.foto} alt={t.alt} fill sizes="(min-width: 52rem) 40rem, 100vw" quality={50} />
            </div>
            <div className={styles.tiendaDatos}>
              <h2>{t.nombre}</h2>
              <p>{t.lema}</p>
              <dl>
                <dt>Dirección</dt>
                <dd>{t.direccion}</dd>
                <dt>Horario</dt>
                <dd>{t.horario}</dd>
                <dt>Domingos</dt>
                <dd>{t.domingo}</dd>
                <dt>Qué hay</dt>
                <dd>{t.tiene}</dd>
              </dl>
            </div>
          </article>
        ))}
      </div>

      <div className={styles.columnas}>
        <section className={styles.seccion}>
          <h2>Cada semana en la mesa</h2>
          <table className={styles.tabla}>
            <tbody>
              {SEMANA.map(([dia, que]) => (
                <tr key={dia}>
                  <th scope="row">{dia}</th>
                  <td>{que}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            No hace falta saber jugar ni traer nada. Si es tu primera vez, dilo al entrar y te
            sentamos con alguien que explique bien.
          </p>
        </section>
        <aside className={styles.lateral}>
          <div className={styles.tarjeta}>
            <h2>Reserva online, recoge en tienda</h2>
            <p>
              Lo que reservas en la web te espera en el mostrador, sin gastos de envío. Te avisamos
              por correo cuando esté apartado.
            </p>
            <p>
              <Link href="/ayuda#recogida" className="boton-hueco">
                Cómo funciona
              </Link>
            </p>
          </div>
          <p className={styles.tarjeta}>
            Las tiendas, direcciones y horarios son inventados: esto es una demostración.
          </p>
        </aside>
      </div>
    </main>
  );
}
