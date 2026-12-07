import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell, Pager, pageFrom } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { formatDateTime } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { listConversations, PAGE } from "@/server/repositories/admin";

export const metadata: Metadata = { title: "Asistente" };

export default function AdminAsistentePage(props: PageProps<"/admin/asistente">) {
  return (
    <AdminShell current="/admin/asistente" title="Conversaciones del asistente">
      <Suspense fallback={<p>Leyendo las charlas…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/asistente">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = pageFrom(sp.pagina);
  const rows = await listConversations(page);

  return (
    <>
      <p className={styles.discreto}>
        Sin nombres ni correos: cada charla es anónima. Sirve para ver qué pregunta la gente y
        dónde se lía el asistente.
      </p>
      {rows.length === 0 ? (
        <p>Nadie ha hablado con el asistente todavía.</p>
      ) : (
        <div className={styles.tablaCaja}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th scope="col">Empezó</th>
                <th scope="col">Último mensaje</th>
                <th scope="col">Modo</th>
                <th scope="col" className={styles.num}>Mensajes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/asistente/${c.id}`}>{formatDateTime(c.startedAt)}</Link>
                  </td>
                  <td>{formatDateTime(c.lastMessageAt)}</td>
                  <td>{c.mode === "ai" ? "IA" : "Guiado"}</td>
                  <td className={styles.num}>{c.messages}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={rows[0]?.total ?? 0} perPage={PAGE} href={(p) => `/admin/asistente?pagina=${p}`} />
    </>
  );
}
