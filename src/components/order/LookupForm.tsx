"use client";

import { useActionState } from "react";
import { lookupOrderAction } from "@/actions/orders";
import { OrderDetail } from "./OrderDetail";
import styles from "./Order.module.css";

export function LookupForm() {
  const [state, submit, pending] = useActionState(lookupOrderAction, null);
  const values = state?.kind === "error" ? state.values : { code: "", email: "" };

  return (
    <>
      <form action={submit} className={styles.consulta} noValidate>
        <div>
          <label htmlFor="consulta-codigo">Código</label>
          <input
            id="consulta-codigo"
            name="code"
            placeholder="BA-XXXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
            defaultValue={values.code}
          />
        </div>
        <div>
          <label htmlFor="consulta-correo">Correo</label>
          <input id="consulta-correo" name="email" type="email" autoComplete="email" required defaultValue={values.email} />
        </div>
        <button type="submit" disabled={pending}>
          {pending ? "Buscando…" : "Buscar"}
        </button>
        {state?.kind === "error" && (
          <p className={styles.error} role="alert">
            {state.message}
          </p>
        )}
      </form>

      {state?.kind === "found" && <OrderDetail order={state.order} />}
    </>
  );
}
