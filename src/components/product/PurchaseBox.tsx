"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { addToCartAction } from "@/actions/cart";
import type { Availability } from "@/server/services/availability";
import { PriceTag } from "./PriceTag";
import { ReserveForm } from "./ReserveForm";
import { StockBadge } from "./StockBadge";
import styles from "./PurchaseBox.module.css";

export type VariantOption = {
  id: number;
  sku: string;
  label: string;
  priceCents: number;
  compareAtCents: number | null;
  isDefault: boolean;
  availability: Availability;
};

export function PurchaseBox({ variants }: { variants: VariantOption[] }) {
  const initial = variants.find((v) => v.isDefault && v.availability.kind !== "sold_out") ?? variants[0];
  const [selectedId, setSelectedId] = useState(initial?.id);
  const [reserving, setReserving] = useState(false);
  const [state, add, adding] = useActionState(addToCartAction, null);
  const groupId = useId();
  const selected = variants.find((v) => v.id === selectedId) ?? initial;
  if (!selected) return null;

  const canBuy = selected.availability.kind === "in_stock" || selected.availability.kind === "low_stock";
  const canReserve = selected.availability.kind === "reservable";

  return (
    <div className={styles.caja}>
      {variants.length > 1 && (
        <fieldset className={styles.variantes}>
          <legend>Elige versión</legend>
          <div className={styles.opciones}>
            {variants.map((v) => (
              <label key={v.id} className={styles.opcion}>
                <input
                  type="radio"
                  name={`variante-${groupId}`}
                  value={v.id}
                  checked={v.id === selected.id}
                  onChange={() => {
                    setSelectedId(v.id);
                    setReserving(false);
                  }}
                />
                <span>
                  {v.label}
                  {v.availability.kind === "sold_out" && <small> · agotada</small>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className={styles.linea} aria-live="polite">
        <PriceTag cents={selected.priceCents} compareAtCents={selected.compareAtCents} size="lg" />
        <StockBadge availability={selected.availability} />
      </div>

      <p className={styles.sku}>
        Ref. <span className="precio">{selected.sku}</span>
      </p>

      <div className={styles.botones}>
        {canBuy && (
          <form action={add}>
            <input type="hidden" name="variantId" value={selected.id} />
            <input type="hidden" name="quantity" value="1" />
            <button type="submit" className={styles.comprar} disabled={adding}>
              {adding ? "Metiendo en la caja…" : "Añadir al carrito"}
            </button>
          </form>
        )}
        {canReserve && !reserving && (
          <button type="button" className={styles.reservar} onClick={() => setReserving(true)}>
            Reservar con mi correo
          </button>
        )}
        {!canBuy && !canReserve && (
          <p className={styles.agotado}>
            Se nos ha acabado y no hay más de camino. Si vuelve, saldrá en el boletín.
          </p>
        )}
      </div>

      {canReserve && reserving && selected.availability.kind === "reservable" && (
        <ReserveForm
          key={selected.id}
          variantId={selected.id}
          maxUnits={selected.availability.units}
          arrives={selected.availability.arrives}
        />
      )}

      {/* la región "status" no cambia (si se remonta, el lector de pantalla no la anuncia);
          el span lleva "at" de key para que la animación se repita con el mismo mensaje */}
      <p className={styles.aviso} role="status">
        {state && (
          <span data-ok={state.ok} key={state.at}>
            {state.message}
            {state.ok && (
              <>
                {" "}
                <Link href="/carrito">Ver carrito</Link>
              </>
            )}
          </span>
        )}
      </p>
    </div>
  );
}
