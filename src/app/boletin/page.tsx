import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import styles from "@/components/newsletter/Newsletter.module.css";
import { getCategoryTree } from "@/server/services/catalog";
import { emailIsSimulated } from "@/server/services/email";

export const metadata: Metadata = {
  title: "Boletín",
  description: "Un correo cuando llega algo gordo o vuelve lo que se agotó. Poco y sin relleno.",
};

const ERRORES: Record<string, string> = {
  not_found: "El enlace ha caducado o ya se usó. Apúntate otra vez y te mandamos uno nuevo.",
  rate_limited: "Demasiados intentos seguidos. Espera un poco.",
};

export default async function BoletinPage(props: PageProps<"/boletin">) {
  const categories = await getCategoryTree();

  return (
    <main id="contenido" className={styles.pagina}>
      <h1>El boletín del Arconte</h1>
      <Suspense>
        <Avisos searchParams={props.searchParams} />
      </Suspense>
      <p className={styles.intro}>
        Un correo cuando llega algo gordo, cuando vuelve lo que se agotó o cuando abrimos reservas
        de algo raro. Poco y sin relleno. Te pedimos confirmación por correo antes de apuntarte, y
        darte de baja es un clic.
      </p>
      {emailIsSimulated() && (
        <p className={styles.intro}>
          (En esta demo los correos no salen de verdad: quedan apuntados en el panel de administración.)
        </p>
      )}
      <NewsletterForm categories={categories.map(({ slug, name }) => ({ slug, name }))} />
    </main>
  );
}

async function Avisos({ searchParams }: { searchParams: PageProps<"/boletin">["searchParams"] }) {
  const sp = await searchParams;
  if (sp.confirmado === "1") {
    return (
      <p className={styles.aviso} role="status">
        <strong>Confirmado.</strong> Ya estás dentro. Te hemos mandado un correo con el enlace para
        darte de baja cuando quieras.
      </p>
    );
  }
  if (sp.baja === "1") {
    return (
      <p className={styles.aviso} role="status">
        Te has dado de baja. No te escribiremos más (y sin rencor).
      </p>
    );
  }
  if (typeof sp.error === "string") {
    return (
      <p className={styles.aviso} data-tipo="error" role="alert">
        {ERRORES[sp.error] ?? "Algo ha fallado. Inténtalo de nuevo."}
      </p>
    );
  }
  return null;
}
