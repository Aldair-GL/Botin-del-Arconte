import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { confirmSubscriptionAction } from "@/actions/newsletter";
import styles from "@/components/newsletter/Newsletter.module.css";
import { checkConfirmLink } from "@/server/services/newsletter";

export const metadata: Metadata = {
  title: "Confirmar el boletín",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ConfirmarPage(props: PageProps<"/boletin/confirmar/[token]">) {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Confirmar el boletín</h1>
      <Suspense fallback={<p className={styles.intro}>Comprobando el enlace…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params }: { params: PageProps<"/boletin/confirmar/[token]">["params"] }) {
  const { token } = await params;

  if ((await checkConfirmLink(token)) === "invalid") {
    return (
      <div className={styles.tarjeta}>
        <p>Este enlace ha caducado (duran 48 horas) o ya se usó.</p>
        <Link href="/boletin">Apuntarme otra vez</Link>
      </div>
    );
  }

  // se pide un clic a propósito: abrir el enlace no confirma nada
  return (
    <form action={confirmSubscriptionAction} className={styles.tarjeta}>
      <input type="hidden" name="token" value={token} />
      <p>Un último paso: confirma que quieres recibir el boletín en este correo.</p>
      <button type="submit" className={styles.boton}>
        Sí, quiero el boletín
      </button>
    </form>
  );
}
