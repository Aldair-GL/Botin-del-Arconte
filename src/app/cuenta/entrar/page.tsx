import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loginAction } from "@/actions/accounts";
import styles from "@/components/account/Account.module.css";
import { FieldForm } from "@/components/account/FieldForm";
import { safeNext } from "@/server/auth/session";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default function EntrarPage(props: PageProps<"/cuenta/entrar">) {
  return (
    <main id="contenido" className={`${styles.pagina} ${styles.estrecha}`}>
      <h1>Entrar</h1>
      <p className={styles.intro}>
        No hace falta cuenta para comprar. Sirve para tener tus pedidos juntos, guardar direcciones
        y apuntar lo que te gusta.
      </p>
      <Suspense>
        <Formulario searchParams={props.searchParams} />
      </Suspense>
      <p className={styles.enlaces}>
        <Link href="/cuenta/registro">Crear una cuenta</Link>
        <Link href="/cuenta/recuperar">He olvidado la contraseña</Link>
      </p>
    </main>
  );
}

async function Formulario({ searchParams }: { searchParams: PageProps<"/cuenta/entrar">["searchParams"] }) {
  const sp = await searchParams;
  return (
    <>
      {sp.cambiada === "1" && (
        <p className={styles.aviso} role="status">
          Contraseña cambiada. Por seguridad hemos cerrado todas tus sesiones: entra con la nueva.
        </p>
      )}
      <FieldForm
        action={loginAction}
        hidden={{ next: safeNext(sp.next) }}
        fields={[
          { name: "email", label: "Correo", type: "email", autoComplete: "email" },
          { name: "password", label: "Contraseña", type: "password", autoComplete: "current-password" },
        ]}
        submit="Entrar"
        pending="Comprobando…"
      />
    </>
  );
}
