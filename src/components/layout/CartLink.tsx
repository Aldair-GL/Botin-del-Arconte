import { cookies } from "next/headers";
import Link from "next/link";
import { CART_COOKIE } from "@/server/http/cart-cookie";
import { getCart, parseCartId } from "@/server/services/cart";

// Va dentro de <Suspense>: lee la cookie, así que no puede formar parte del HTML estático.
export async function CartLink({ className }: { className: string }) {
  const cartId = parseCartId((await cookies()).get(CART_COOKIE)?.value);
  const { units } = await getCart(cartId);

  return (
    <Link href="/carrito" className={className}>
      Carrito
      {units > 0 && (
        <>
          {" "}
          <span className="contador" aria-hidden="true">
            {units}
          </span>
          <span className="visualmente-oculto">, {units === 1 ? "1 artículo" : `${units} artículos`}</span>
        </>
      )}
    </Link>
  );
}
