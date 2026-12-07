import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { formatDateTime } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { findConversation } from "@/server/repositories/admin";

export const metadata: Metadata = { title: "Conversación" };

const QUIEN = { user: "Cliente", assistant: "Asistente", tool: "Consulta" } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminConversacionPage(props: PageProps<"/admin/asistente/[id]">) {
  return (
    <AdminShell current="/admin/asistente" title="Conversación">
      <Suspense fallback={<p>Leyendo…</p>}>
        <Contenido {...props} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ params }: PageProps<"/admin/asistente/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const conv = await findConversation(id);
  if (!conv) notFound();

  return (
    <>
      <p className={styles.discreto}>
        {conv.mode === "ai" ? "Con IA" : "Modo guiado"} · empezó {formatDateTime(conv.startedAt)}
      </p>
      <ol className={styles.chat}>
        {conv.messages.map((m, i) => (
          <li key={i} data-rol={m.role}>
            <p className={styles.discreto}>
              {QUIEN[m.role]}
              {m.toolName && ` · ${m.toolName}`} · {formatDateTime(m.createdAt)}
            </p>
            {m.role === "tool" && m.toolInput ? (
              <pre>{JSON.stringify(m.toolInput, null, 2)}</pre>
            ) : null}
            <p>{m.content}</p>
          </li>
        ))}
      </ol>
      <p>
        <Link href="/admin/asistente">← Todas las conversaciones</Link>
      </p>
    </>
  );
}
