import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { requireAdmin } from "@/server/auth/admin";
import { dashboardCounts } from "@/server/repositories/admin";
import { emailIsSimulated } from "@/server/services/email";

// la plantilla "%s · Panel" del layout no se aplica a la página de su mismo segmento
export const metadata: Metadata = { title: { absolute: "Resumen · Panel" } };

export default function AdminPage() {
  return (
    <AdminShell current="/admin" title="Cómo va la tienda">
      <Suspense fallback={<p>Contando…</p>}>
        <Contenido />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido() {
  await requireAdmin();
  const c = await dashboardCounts();
  const cards = [
    { href: "/admin/pedidos?estado=pending", n: c.openOrders, label: "pedidos por preparar o enviar" },
    { href: "/admin/reservas?estado=active", n: c.openReservations, label: "reservas abiertas" },
    { href: "/admin/stock", n: c.lowStock, label: "variantes con 1 o 2 unidades" },
    { href: "/admin/boletin", n: c.subscribers, label: "suscriptores confirmados" },
    { href: "/admin/boletin#correos", n: c.emailsToday, label: "correos en las últimas 24 h" },
  ];
  return (
    <>
      <ul role="list" className={styles.cifras}>
        {cards.map((card) => (
          <li key={card.href}>
            <Link href={card.href}>
              <strong>{card.n}</strong>
              <span>{card.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {emailIsSimulated() && (
        <p className={styles.discreto}>
          Sin clave de Resend: los correos no salen, solo se apuntan (los ves en «Boletín y correos»).
        </p>
      )}
    </>
  );
}
