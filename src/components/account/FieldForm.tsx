"use client";

import { useActionState } from "react";
import type { FormState } from "@/actions/accounts";
import styles from "./Account.module.css";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  hint?: string;
  optional?: boolean;
  inputMode?: "numeric";
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
  pending: string;
  hidden?: Record<string, string>;
  initial?: Record<string, string>;
  danger?: boolean;
};

// Formulario de cuenta con los errores junto a cada campo. Lo usan registro, entrada,
// contraseña, direcciones y borrar la cuenta.
export function FieldForm({ action, fields, submit, pending: pendingLabel, hidden, initial, danger }: Props) {
  const [state, run, pending] = useActionState(action, null);
  const errors = state?.errors ?? {};

  if (state?.ok) {
    return (
      <p className={styles.aviso} role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={run} className={styles.form} noValidate>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {fields.map((f) => {
        const id = `campo-${f.name}`;
        const described = [errors[f.name] && `${id}-error`, f.hint && `${id}-pista`].filter(Boolean).join(" ");
        return (
          <div key={f.name} className={styles.campo}>
            <label htmlFor={id}>{f.label}</label>
            <input
              id={id}
              name={f.name}
              type={f.type ?? "text"}
              autoComplete={f.autoComplete}
              inputMode={f.inputMode}
              required={!f.optional}
              defaultValue={f.type === "password" ? undefined : (state?.values[f.name] ?? initial?.[f.name] ?? "")}
              aria-invalid={errors[f.name] ? true : undefined}
              aria-describedby={described || undefined}
            />
            {f.hint && (
              <p id={`${id}-pista`} className={styles.pista}>
                {f.hint}
              </p>
            )}
            {errors[f.name] && (
              <p id={`${id}-error`} className={styles.error}>
                {errors[f.name]}
              </p>
            )}
          </div>
        );
      })}
      {state?.message && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className={danger ? styles.peligro : styles.boton} disabled={pending}>
        {pending ? pendingLabel : submit}
      </button>
    </form>
  );
}
