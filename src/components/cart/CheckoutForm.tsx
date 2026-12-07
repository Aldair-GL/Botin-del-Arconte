"use client";

import { useActionState } from "react";
import { checkoutAction } from "@/actions/orders";
import styles from "./CheckoutForm.module.css";

const FIELDS = [
  { name: "fullName", label: "Nombre y apellidos", autoComplete: "name", wide: true },
  { name: "email", label: "Correo", autoComplete: "email", type: "email", wide: true, hint: "Ahí te llega el enlace para seguir el pedido." },
  { name: "line1", label: "Dirección", autoComplete: "address-line1", wide: true },
  { name: "line2", label: "Piso, puerta… (opcional)", autoComplete: "address-line2", wide: true, optional: true },
  { name: "postalCode", label: "Código postal", autoComplete: "postal-code", inputMode: "numeric" as const },
  { name: "city", label: "Localidad", autoComplete: "address-level2" },
  { name: "province", label: "Provincia", autoComplete: "address-level1", wide: true },
];

export function CheckoutForm({ initial }: { initial?: Record<string, string> }) {
  const [state, submit, pending] = useActionState(checkoutAction, null);
  const errors = state?.errors ?? {};

  return (
    <form action={submit} className={styles.form} noValidate>
      <fieldset className={styles.datos}>
        <legend>¿A dónde lo mandamos? (de mentira)</legend>
        {FIELDS.map((f) => {
          const id = `caja-${f.name}`;
          const error = errors[f.name];
          return (
            <div key={f.name} className={f.wide ? styles.ancho : undefined}>
              <label htmlFor={id}>{f.label}</label>
              <input
                id={id}
                name={f.name}
                type={f.type ?? "text"}
                autoComplete={f.autoComplete}
                inputMode={f.inputMode}
                required={!f.optional}
                defaultValue={state?.values[f.name] ?? initial?.[f.name] ?? ""}
                aria-invalid={error ? true : undefined}
                aria-describedby={[error ? `${id}-error` : null, f.hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined}
              />
              {f.hint && (
                <p id={`${id}-hint`} className={styles.pista}>
                  {f.hint}
                </p>
              )}
              {error && (
                <p id={`${id}-error`} className={styles.error}>
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </fieldset>

      <fieldset className={styles.pago}>
        <legend>Pago</legend>
        <p>
          Aquí iría la pasarela de pago. Como esto es una demo, no hay tarjeta que meter ni nada
          que cobrar: el pedido se crea, se descuenta el stock y ya.
        </p>
        <label className={styles.casilla}>
          <input
            type="checkbox"
            name="simulation"
            aria-invalid={errors.simulation ? true : undefined}
            aria-describedby={errors.simulation ? "caja-simulation-error" : undefined}
          />
          Entiendo que es una simulación y que no se cobra ni se envía nada.
        </label>
        {errors.simulation && (
          <p id="caja-simulation-error" className={styles.error}>
            {errors.simulation}
          </p>
        )}
      </fieldset>

      {state?.message && (
        <p className={styles.mensaje} role="alert">
          {state.message}
        </p>
      )}

      <button type="submit" className={styles.confirmar} disabled={pending}>
        {pending ? "Sellando el pedido…" : "Confirmar pedido (simulado)"}
      </button>
    </form>
  );
}
