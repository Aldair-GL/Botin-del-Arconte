import type { Metadata } from "next";
import Link from "next/link";
import { forgotPasswordAction } from "@/actions/accounts";
import styles from "@/components/account/Account.module.css";
import { FieldForm } from "@/components/account/FieldForm";

export const metadata: Metadata = { title: "Recuperar la contraseña", robots: { index: false } };

export default function RecuperarPage() {
  return (
    <main id="contenido" className={`${styles.pagina} ${styles.estrecha}`}>
      <h1>Recuperar la contraseña</h1>
      <p className={styles.intro}>Te mandamos un enlace para elegir otra. Caduca en una hora.</p>
      <FieldForm
        action={forgotPasswordAction}
        fields={[{ name: "email", label: "Correo de la cuenta", type: "email", autoComplete: "email" }]}
        submit="Mandarme el enlace"
        pending="Enviando…"
      />
      <p className={styles.enlaces}>
        <Link href="/cuenta/entrar">Volver a entrar</Link>
      </p>
    </main>
  );
}
