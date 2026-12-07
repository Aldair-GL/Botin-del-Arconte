import styles from "./AvisoDemo.module.css";

export function AvisoDemo() {
  return (
    <p className={styles.aviso} role="note">
      <strong>Proyecto de demostración:</strong> no se realizan ventas ni cobros reales. Los
      productos y universos son inventados.
    </p>
  );
}
