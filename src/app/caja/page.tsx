import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/cart/Cart.module.css";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { Receipt } from "@/components/cart/Receipt";
import { formatPrice } from "@/lib/format";
import { CART_COOKIE } from "@/server/http/cart-cookie";
import { getCart, parseCartId } from "@/server/services/cart";

export const metadata: Metadata = { title: "Caja", robots: { index: false } };

export default function CajaPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Caja</h1>
      <p className={styles.intro}>
        Sin cuenta y sin tarjeta. Te pedimos lo justo para que el pedido parezca de verdad.
      </p>
      <Suspense fallback={<p>Preparando el mostrador…</p>}>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  const cart = await getCart(parseCartId((await cookies()).get(CART_COOKIE)?.value));
  if (cart.lines.length === 0 || cart.lines.some((l) => l.problem)) redirect("/carrito");

  return (
    <>
      <CheckoutForm />
      <Receipt totals={cart.totals}>
        <ul role="list" className={styles.lineas}>
          {cart.lines.map((l) => (
            <li key={l.variantId} style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
              <span>
                {l.quantity} × {l.productName}
                {l.variantLabel ? ` (${l.variantLabel})` : ""}
              </span>
              <span>{formatPrice(l.unitPriceCents * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <Link href="/carrito">Cambiar algo</Link>
      </Receipt>
    </>
  );
}
