import { toggleWishAction } from "@/actions/accounts";
import { getCurrentCustomer } from "@/server/auth/session";
import * as repo from "@/server/repositories/accounts";
import styles from "./PurchaseBox.module.css";

// Dentro de <Suspense>: sin sesión manda a entrar y vuelve a la ficha.
export async function WishButton({ slug }: { slug: string }) {
  const customer = await getCurrentCustomer();
  const productId = customer ? await repo.productIdBySlug(slug) : null;
  const wished = customer && productId ? await repo.isWished(customer.id, productId) : false;

  return (
    <form action={toggleWishAction} className={styles.deseo}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="back" value={`/producto/${slug}`} />
      <button type="submit" aria-pressed={customer ? wished : undefined}>
        <span aria-hidden="true">{wished ? "★" : "☆"}</span> {wished ? "En tu lista" : "Guardar en mi lista"}
      </button>
    </form>
  );
}
