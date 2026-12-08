import type { Metadata } from "next";
import Link from "next/link";
import { Dado } from "@/components/layout/Dado";
import styles from "@/components/layout/Pagina.module.css";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

const SECCIONES = [
  ["cartas", "Cartas"],
  ["figuras", "Figuras"],
  ["merch-anime", "Anime"],
  ["videojuegos", "Videojuegos"],
  ["juegos-de-mesa", "Juegos de mesa"],
  ["accesorios", "Accesorios"],
] as const;

export default function NotFound() {
  return (
    <main id="contenido" className={styles.error}>
      <Dado cara="1" className={styles.dado} />
      <p className={styles.antetitulo}>Error 404 · pifia crítica</p>
      <h1>Esta página no está en el mapa</h1>
      <p>
        Puede que el enlace sea antiguo o que el producto ya no esté a la venta. Lo que sí está es
        todo lo demás:
      </p>
      <div className={styles.acciones}>
        <Link href="/tienda" className="boton">
          Ver el catálogo
        </Link>
        <Link href="/" className="boton-hueco">
          Volver a la portada
        </Link>
      </div>
      <ul role="list" className={styles.atajos}>
        {SECCIONES.map(([slug, nombre]) => (
          <li key={slug} className={styles.indice}>
            <Link href={`/tienda/${slug}`}>{nombre}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
