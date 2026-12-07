import Link from "next/link";
import { adminLogoutAction } from "@/actions/admin";
import styles from "./Admin.module.css";

const SECTIONS = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/reservas", label: "Reservas" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/boletin", label: "Boletín y correos" },
  { href: "/admin/asistente", label: "Asistente" },
] as const;

export type AdminSection = (typeof SECTIONS)[number]["href"];

export function AdminShell({ current, title, children }: { current: AdminSection; title: string; children: React.ReactNode }) {
  return (
    <main id="contenido" className={styles.panel}>
      <header className={styles.cabecera}>
        <p className={styles.marca}>Trastienda</p>
        <nav aria-label="Panel">
          <ul role="list">
            {SECTIONS.map((s) => (
              <li key={s.href}>
                <Link href={s.href} aria-current={s.href === current ? "page" : undefined}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <form action={adminLogoutAction}>
          <button type="submit" className={styles.enlace}>
            Cerrar el panel
          </button>
        </form>
      </header>
      <h1>{title}</h1>
      {children}
    </main>
  );
}

const OK: Record<string, string> = {
  estado: "Estado cambiado.",
  stock: "Stock guardado.",
  recibido: "Envío recibido. Las reservas que cubre están avisadas.",
  precio: "Precio guardado.",
};

const ERROR: Record<string, string> = {
  not_allowed: "Ese cambio no está permitido en el estado actual.",
  invalid: "Algún dato no es válido.",
  not_found: "No existe (puede que lo haya cambiado otra persona).",
};

// Avisos tras una acción (?ok=… / ?error=…). En la URL solo van códigos, nunca texto.
export function AdminNotice({ ok, error }: { ok?: string | string[]; error?: string | string[] }) {
  if (typeof error === "string") {
    return (
      <p className={styles.aviso} data-tipo="error" role="alert">
        {ERROR[error] ?? "Algo ha fallado. Mira los registros del servidor."}
      </p>
    );
  }
  if (typeof ok === "string" && OK[ok]) {
    return (
      <p className={styles.aviso} role="status">
        {OK[ok]}
      </p>
    );
  }
  return null;
}

export function Pager({ page, total, perPage, href }: { page: number; total: number; perPage: number; href: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages === 1) return null;
  return (
    <nav aria-label="Páginas" className={styles.paginas}>
      {page > 1 && <Link href={href(page - 1)}>← Anterior</Link>}
      <span>
        Página {page} de {pages}
      </span>
      {page < pages && <Link href={href(page + 1)}>Siguiente →</Link>}
    </nav>
  );
}

export function pageFrom(value: string | string[] | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 10_000 ? n : 1;
}
