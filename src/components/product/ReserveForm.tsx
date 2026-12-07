"use client";

import { useActionState } from "react";
import { reserveAction } from "@/actions/reservations";
import { formatShortDate } from "@/lib/format";
import styles from "./PurchaseBox.module.css";

type Props = { variantId: number; maxUnits: number; arrives: string | null };

export function ReserveForm({ variantId, maxUnits, arrives }: Props) {
  const [state, submit, pending] = useActionState(reserveAction, null);
  const errors = state?.errors ?? {};
  const max = Math.max(1, Math.min(5, maxUnits));

  const field = (name: string) => ({
    id: `reserva-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `reserva-${name}-error` : undefined,
    defaultValue: state?.values[name] ?? "",
  });
  const error = (name: string) =>
    errors[name] && (
      <p id={`reserva-${name}-error`} className={styles.error}>
        {errors[name]}
      </p>
    );

  return (
    <form action={submit} className={styles.reserva} noValidate>
      <p className={styles.reservaIntro}>
        Te la apartamos de lo que viene de camino
        {arrives ? <> (llega hacia el {formatShortDate(arrives)})</> : null}. Sin pagar nada: te
        mandamos un enlace para ver cómo va o anularla.
      </p>
      <input type="hidden" name="variantId" value={variantId} />

      <div>
        <label htmlFor="reserva-fullName">Nombre</label>
        {/* aparece al pulsar "Reservar": el foco salta aquí para no perderlo */}
        <input {...field("fullName")} autoComplete="name" required autoFocus />
        {error("fullName")}
      </div>
      <div>
        <label htmlFor="reserva-email">Correo</label>
        <input {...field("email")} type="email" autoComplete="email" required />
        {error("email")}
      </div>
      <div>
        <label htmlFor="reserva-quantity">Unidades</label>
        <select {...field("quantity")} defaultValue={state?.values.quantity || "1"}>
          {Array.from({ length: max }, (_, i) => (
            <option key={i + 1}>{i + 1}</option>
          ))}
        </select>
        {error("quantity")}
      </div>

      {state?.message && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}

      <button type="submit" className={styles.reservar} disabled={pending}>
        {pending ? "Apartando…" : "Confirmar reserva"}
      </button>
    </form>
  );
}
