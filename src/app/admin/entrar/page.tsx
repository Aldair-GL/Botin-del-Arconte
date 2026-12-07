import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import styles from "@/components/admin/Admin.module.css";
import { adminConfigured } from "@/server/auth/admin";

export const metadata: Metadata = { title: "Entrar" };

export default function AdminEntrarPage() {
  return (
    <main id="contenido" className={styles.panel}>
      <h1>Trastienda</h1>
      {adminConfigured() ? (
        <AdminLoginForm />
      ) : (
        <p className={styles.aviso} data-tipo="error">
          El panel está cerrado: faltan <code>ADMIN_EMAIL</code> y <code>ADMIN_PASSWORD_HASH</code> en las
          variables de entorno. El README explica cómo generarlas con <code>npm run admin:hash</code>.
        </p>
      )}
    </main>
  );
}
