import Link from "next/link";
import { logoutAction } from "@/actions/accounts";
import styles from "./Account.module.css";

const TABS = [
  { href: "/cuenta", label: "Resumen" },
  { href: "/cuenta/pedidos", label: "Pedidos y reservas" },
  { href: "/cuenta/direcciones", label: "Direcciones" },
  { href: "/cuenta/deseos", label: "Lista de deseos" },
] as const;

export function AccountTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav aria-label="Mi cuenta">
      <ul role="list" className={styles.pestanas}>
        {TABS.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={t.href === current ? "page" : undefined}>
              {t.label}
            </Link>
          </li>
        ))}
        <li>
          <form action={logoutAction}>
            <button type="submit" className={styles.linkBoton} style={{ padding: "0.5rem 0.75rem" }}>
              Salir
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
