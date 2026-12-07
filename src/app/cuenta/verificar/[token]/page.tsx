import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { verifyEmailAction } from "@/actions/accounts";
import styles from "@/components/account/Account.module.css";
import { isLiveLink } from "@/server/services/accounts";

export const metadata: Metadata = {
  title: "Confirmar el correo",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function VerificarPage(props: PageProps<"/cuenta/verificar/[token]">) {
  return (
    <main id="contenido" className={`${styles.pagina} ${styles.estrecha}`}>
      <h1>Confirmar el correo</h1>
      <Suspense fallback={<p className={styles.intro}>Comprobando el enlace…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params }: { params: PageProps<"/cuenta/verificar/[token]">["params"] }) {
  const { token } = await params;
  if (!(await isLiveLink(token, "verify_email"))) {
    return (
      <p className={styles.aviso} data-tipo="error">
        Este enlace ha caducado o ya se usó. Desde <Link href="/cuenta">tu cuenta</Link> puedes pedir otro.
      </p>
    );
  }
  // un clic a propósito: los antivirus del correo abren los enlaces solos
  return (
    <form action={verifyEmailAction} className={styles.bloque}>
      <input type="hidden" name="token" value={token} />
      <p>Confirma que este correo es tuyo. Lo que compraste o reservaste con él pasará a tu cuenta.</p>
      <button type="submit" className={styles.boton}>
        Sí, es mío
      </button>
    </form>
  );
}
