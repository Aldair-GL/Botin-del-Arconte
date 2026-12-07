import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { unsubscribeAction } from "@/actions/newsletter";
import styles from "@/components/newsletter/Newsletter.module.css";
import { unsubscribeLinkLooksValid } from "@/server/services/newsletter";

export const metadata: Metadata = {
  title: "Darse de baja",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function BajaPage(props: PageProps<"/boletin/baja/[token]">) {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Darse de baja</h1>
      <Suspense fallback={<p className={styles.intro}>Comprobando el enlace…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params }: { params: PageProps<"/boletin/baja/[token]">["params"] }) {
  const { token } = await params;

  if (!unsubscribeLinkLooksValid(token)) {
    return (
      <div className={styles.tarjeta}>
        <p>Este enlace de baja no es válido. Copia el del último correo entero, sin cortarlo.</p>
        <Link href="/">Volver a la tienda</Link>
      </div>
    );
  }

  return (
    <form action={unsubscribeAction} className={styles.tarjeta}>
      <input type="hidden" name="token" value={token} />
      <p>¿Dejamos de escribirte? Puedes volver a apuntarte cuando quieras.</p>
      <button type="submit" className={styles.boton}>
        Darme de baja
      </button>
    </form>
  );
}
