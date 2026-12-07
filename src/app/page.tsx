import styles from "./page.module.css";

// Portada provisional: la de verdad llega con el catálogo.
export default function Portada() {
  return (
    <main id="contenido" className={styles.mesa}>
      <section className={styles.nota} aria-labelledby="titulo">
        <p className={styles.antetitulo}>Abierto de madrugada</p>
        <h1 id="titulo">El Botín del Arconte</h1>
        <p>
          Cartas, figuras y juegos de mesa de universos que no existen. El Arconte lo guarda todo
          en el desván; nosotros solo ponemos las etiquetas.
        </p>
      </section>

      <p className={styles.etiqueta}>
        <span className="precio">0,00 €</span>
        <span>lo que vas a pagar aquí</span>
      </p>
    </main>
  );
}
