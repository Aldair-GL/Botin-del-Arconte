import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LineControls } from "@/components/cart/LineControls";
import { Receipt } from "@/components/cart/Receipt";
import styles from "@/components/cart/Cart.module.css";
import { formatPrice } from "@/lib/format";
import { CART_COOKIE } from "@/server/http/cart-cookie";
import { getCart, parseCartId } from "@/server/services/cart";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function CarritoPage() {
  return (
    <main id="contenido" className={styles.pagina}>
      <h1>Tu carrito</h1>
      <Suspense fallback={<p className={styles.intro}>Contando lo que llevas…</p>}>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  const cart = await getCart(parseCartId((await cookies()).get(CART_COOKIE)?.value));

  if (cart.lines.length === 0) {
    return (
      <div className={styles.vacio}>
        <p className={styles.vacioTitulo}>Tu carrito está vacío.</p>
        <p>El Arconte te mira con decepción. Empieza por lo que acaba de llegar o por tu sección favorita.</p>
        <div className={styles.vacioAcciones}>
          <Link href="/tienda?orden=novedades" className="boton">
            Ver novedades
          </Link>
          <Link href="/tienda?disp=reserva" className="boton-hueco">
            Lo que viene de camino
          </Link>
        </div>
      </div>
    );
  }

  const hasProblems = cart.lines.some((l) => l.problem);

  return (
    <>
      <ul role="list" className={styles.lineas}>
        {cart.lines.map((line) => (
          <li key={line.variantId} className={styles.linea}>
            {line.cover && <Image src={line.cover} alt="" width={88} height={110} unoptimized />}
            <div className={styles.lineaTexto}>
              <Link href={`/producto/${line.productSlug}`}>{line.productName}</Link>
              {line.variantLabel && <span className={styles.variante}>{line.variantLabel}</span>}
              <span className={styles.variante}>{formatPrice(line.unitPriceCents)} / ud.</span>
              {line.problem === "unavailable" && (
                <span className={styles.problema}>Se ha agotado mientras tanto. Quítalo para seguir.</span>
              )}
              {line.problem === "not_enough" && (
                <span className={styles.problema}>
                  Solo quedan {line.maxQuantity}. Baja la cantidad para seguir.
                </span>
              )}
            </div>
            <div className={styles.lineaPrecio}>
              <LineControls
                variantId={line.variantId}
                quantity={line.quantity}
                max={line.maxQuantity}
                name={line.productName}
              />
              <span className={styles.importe}>{formatPrice(line.unitPriceCents * line.quantity)}</span>
            </div>
          </li>
        ))}
      </ul>

      <Receipt totals={cart.totals}>
        {hasProblems ? (
          <span className={styles.boton} aria-disabled="true">
            Revisa las líneas marcadas
          </span>
        ) : (
          <Link href="/caja" className={styles.boton}>
            Pasar por caja
          </Link>
        )}
      </Receipt>
    </>
  );
}
