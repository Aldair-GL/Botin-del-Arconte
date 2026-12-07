"use client";

import { useActionState } from "react";
import { adminLoginAction } from "@/actions/admin";
import styles from "./Admin.module.css";

export function AdminLoginForm() {
  const [state, run, pending] = useActionState(adminLoginAction, null);
  return (
    <form action={run} className={styles.login}>
      <label>
        Correo
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state?.message && (
        <p className={styles.aviso} data-tipo="error" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className={styles.boton} disabled={pending}>
        {pending ? "Comprobando…" : "Entrar"}
      </button>
    </form>
  );
}
