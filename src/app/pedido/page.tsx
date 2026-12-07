import type { Metadata } from "next";
import { LookupForm } from "@/components/order/LookupForm";
import styles from "@/components/order/Order.module.css";

export const metadata: Metadata = {
  title: "Consultar un pedido",
  description: "Mira en qué estado está tu pedido con el código y el correo.",
};

export default function ConsultaPedidoPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Consultar un pedido</h1>
      <p className={styles.intro}>
        ¿Perdiste el enlace? Con el código (BA-…) y el correo puedes ver el estado. Para cancelar
        hace falta el enlace del correo de confirmación.
      </p>
      <LookupForm />
    </main>
  );
}
