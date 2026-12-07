import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { resetPasswordAction } from "@/actions/accounts";
import styles from "@/components/account/Account.module.css";
import { FieldForm } from "@/components/account/FieldForm";
import { isLiveLink } from "@/server/services/accounts";

export const metadata: Metadata = {
  title: "Contraseña nueva",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function RestablecerPage(props: PageProps<"/cuenta/restablecer/[token]">) {
  return (
    <main id="contenido" className={`${styles.pagina} ${styles.estrecha}`}>
      <h1>Contraseña nueva</h1>
      <Suspense fallback={<p className={styles.intro}>Comprobando el enlace…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </main>
  );
}

async function Contenido({ params }: { params: PageProps<"/cuenta/restablecer/[token]">["params"] }) {
  const { token } = await params;
  if (!(await isLiveLink(token, "reset_password"))) {
    return (
      <p className={styles.aviso} data-tipo="error">
        Este enlace ha caducado o ya se usó. <Link href="/cuenta/recuperar">Pide otro</Link>.
      </p>
    );
  }
  return (
    <FieldForm
      action={resetPasswordAction}
      hidden={{ token }}
      fields={[
        {
          name: "password",
          label: "Contraseña nueva",
          type: "password",
          autoComplete: "new-password",
          hint: "Mínimo 10 caracteres. Al cambiarla se cierran todas tus sesiones.",
        },
      ]}
      submit="Guardar contraseña"
      pending="Guardando…"
    />
  );
}
