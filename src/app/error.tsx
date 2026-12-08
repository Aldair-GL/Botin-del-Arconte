"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Dado } from "@/components/layout/Dado";
import styles from "@/components/layout/Pagina.module.css";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="contenido" className={styles.error}>
      <Dado cara="?" className={styles.dado} />
      <p className={styles.antetitulo}>Algo ha fallado</p>
      <h1>Se nos ha caído el dado debajo de la mesa</h1>
      <p>
        Ha habido un problema al cargar esta página. Suele arreglarse volviendo a intentarlo; si no,
        el resto de la tienda sigue abierta.
      </p>
      <div className={styles.acciones}>
        <button type="button" className="boton" onClick={() => retry()}>
          Volver a intentarlo
        </button>
        <Link href="/" className="boton-hueco">
          Ir a la portada
        </Link>
      </div>
    </main>
  );
}
