import Link from "next/link";
import { getCurrentCustomer } from "@/server/auth/session";

// Dentro de <Suspense>: depende de la cookie de sesión.
export async function AccountLink({ className }: { className: string }) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return (
      <Link href="/cuenta/entrar" className={className}>
        Entrar
      </Link>
    );
  }
  return (
    <Link href="/cuenta" className={className}>
      <span className="visualmente-oculto">Mi cuenta: </span>
      {customer.name.split(" ")[0]}
    </Link>
  );
}
