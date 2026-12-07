"use client";

import { useActionState } from "react";
import { updateCartLineAction } from "@/actions/cart";
import styles from "./Cart.module.css";

type Props = { variantId: number; quantity: number; max: number; name: string };

export function LineControls({ variantId, quantity, max, name }: Props) {
  const [state, update, pending] = useActionState(updateCartLineAction, null);

  return (
    <div className={styles.controles}>
      <form action={update} className={styles.cantidad}>
        <input type="hidden" name="variantId" value={variantId} />
        <button
          type="submit"
          name="quantity"
          value={quantity - 1}
          disabled={pending || quantity <= 1}
          aria-label={`Quitar una unidad de ${name}`}
        >
          −
        </button>
        <span className="precio" aria-live="polite" aria-label={`${quantity} unidades`}>
          {quantity}
        </span>
        <button
          type="submit"
          name="quantity"
          value={quantity + 1}
          disabled={pending || quantity >= max}
          aria-label={`Añadir una unidad de ${name}`}
        >
          +
        </button>
      </form>
      <form action={update}>
        <input type="hidden" name="variantId" value={variantId} />
        <input type="hidden" name="quantity" value="0" />
        <button type="submit" className={styles.quitar} disabled={pending}>
          Quitar
        </button>
      </form>
      {state && !state.ok && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
    </div>
  );
}
