"use client";

import { useActionState, useId } from "react";
import { subscribeAction } from "@/actions/newsletter";
import styles from "./Newsletter.module.css";

type Props = {
  // en el pie va solo el correo; en /boletin, también los intereses
  categories?: { slug: string; name: string }[];
};

export function NewsletterForm({ categories }: Props) {
  const [state, submit, pending] = useActionState(subscribeAction, null);
  const id = useId();
  const emailId = `${id}-correo`;
  const msgId = `${id}-mensaje`;

  return (
    <form action={submit} className={styles.form} noValidate>
      <label htmlFor={emailId} className={styles.etiqueta}>
        Tu correo
      </label>
      <div className={styles.fila}>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.email ?? ""}
          aria-invalid={state && !state.ok ? true : undefined}
          aria-describedby={msgId}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Apuntando…" : "Apuntarme"}
        </button>
      </div>

      {categories && categories.length > 0 && (
        <fieldset className={styles.intereses}>
          <legend>¿Qué te interesa? (si no marcas nada, todo)</legend>
          {categories.map((c) => (
            <label key={c.slug}>
              <input type="checkbox" name="interests" value={c.slug} />
              {c.name}
            </label>
          ))}
        </fieldset>
      )}

      <p id={msgId} role="status" className={styles.mensaje} data-ok={state ? state.ok : undefined}>
        {state?.message}
      </p>
    </form>
  );
}
