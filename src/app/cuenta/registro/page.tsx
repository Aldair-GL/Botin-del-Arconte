import type { Metadata } from "next";
import Link from "next/link";
import { registerAction } from "@/actions/accounts";
import styles from "@/components/account/Account.module.css";
import { FieldForm } from "@/components/account/FieldForm";

export const metadata: Metadata = { title: "Crear cuenta", robots: { index: false } };

export default function RegistroPage() {
  return (
    <main id="contenido" className={`${styles.pagina} ${styles.estrecha}`}>
      <h1>Crear cuenta</h1>
      <p className={styles.intro}>
        Cuando confirmes el correo, los pedidos y reservas que hiciste sin cuenta con esa misma
        dirección pasan a tu historial.
      </p>
      <FieldForm
        action={registerAction}
        fields={[
          { name: "name", label: "Nombre", autoComplete: "given-name" },
          { name: "email", label: "Correo", type: "email", autoComplete: "email" },
          {
            name: "password",
            label: "Contraseña",
            type: "password",
            autoComplete: "new-password",
            hint: "Mínimo 10 caracteres. Una frase larga es mejor que una palabra rara.",
          },
        ]}
        submit="Crear cuenta"
        pending="Creando…"
      />
      <p className={styles.enlaces}>
        <Link href="/cuenta/entrar">Ya tengo cuenta</Link>
      </p>
    </main>
  );
}
