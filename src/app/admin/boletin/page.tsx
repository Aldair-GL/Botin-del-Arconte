import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell, Pager, pageFrom } from "@/components/admin/AdminShell";
import styles from "@/components/admin/Admin.module.css";
import { EMAIL_STATUS_LABEL, SUBSCRIBER_STATUS_LABEL } from "@/components/admin/labels";
import { formatDateTime } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { listEmails, listSubscribers, PAGE } from "@/server/repositories/admin";

export const metadata: Metadata = { title: "Boletín y correos" };

export default function AdminBoletinPage(props: PageProps<"/admin/boletin">) {
  return (
    <AdminShell current="/admin/boletin" title="Boletín y correos">
      <Suspense fallback={<p>Abriendo el buzón…</p>}>
        <Contenido searchParams={props.searchParams} />
      </Suspense>
    </AdminShell>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/boletin">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = pageFrom(sp.pagina);
  const [subs, emails] = await Promise.all([listSubscribers(page), listEmails()]);

  return (
    <>
      <section className={styles.bloque} aria-labelledby="suscriptores">
        <h2 id="suscriptores">Suscriptores</h2>
        {subs.length === 0 ? (
          <p>Nadie se ha apuntado todavía.</p>
        ) : (
          <div className={styles.tablaCaja}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th scope="col">Correo</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Le interesa</th>
                  <th scope="col">Alta</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.email}>
                    <td>{s.email}</td>
                    <td>
                      <span className={styles.estado}>{SUBSCRIBER_STATUS_LABEL[s.status]}</span>
                    </td>
                    <td>{s.interests.length ? s.interests.join(", ") : <span className={styles.discreto}>de todo</span>}</td>
                    <td>{formatDateTime(s.confirmedAt ?? s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} total={subs[0]?.total ?? 0} perPage={PAGE} href={(p) => `/admin/boletin?pagina=${p}`} />
      </section>

      <section className={styles.bloque} aria-labelledby="correos-titulo" id="correos">
        <h2 id="correos-titulo">Últimos correos</h2>
        <p className={styles.discreto}>Solo se guarda a quién, qué plantilla y el asunto. El cuerpo lleva enlaces de acceso y no se guarda.</p>
        {emails.length === 0 ? (
          <p>Todavía no ha salido ninguno.</p>
        ) : (
          <div className={styles.tablaCaja}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th scope="col">Cuándo</th>
                  <th scope="col">Para</th>
                  <th scope="col">Asunto</th>
                  <th scope="col">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {emails.map((e, i) => (
                  <tr key={i}>
                    <td>{formatDateTime(e.createdAt)}</td>
                    <td>{e.toEmail}</td>
                    <td>
                      {e.subject}
                      <br />
                      <span className={styles.discreto}>{e.template}</span>
                    </td>
                    <td>
                      <span className={styles.estado}>{EMAIL_STATUS_LABEL[e.status]}</span>
                      {e.error && <span className={styles.discreto}> · {e.error}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
