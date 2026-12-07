"use client";

import { useEffect } from "react";

// Mejora progresiva: sin JavaScript el formulario funciona con el botón "Aplicar";
// con JavaScript se aplica solo al cambiar algo (los campos de texto esperan un poco).
export function AutoSubmit({ formId }: { formId: string }) {
  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const submit = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => form.requestSubmit(), delay);
    };

    const onChange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.type === "search" || target.type === "number") return; // esos van por "input"
      submit(0);
    };
    const onInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.type === "search" || target.type === "number") submit(600);
    };

    // los campos vacíos se desactivan justo antes de enviar para no ensuciar la URL (?q=&min=&max=)
    const onSubmit = () => {
      const empty = [...form.elements].filter(
        (el): el is HTMLInputElement =>
          el instanceof HTMLInputElement && el.name !== "" && el.type !== "checkbox" && el.type !== "radio" && el.value === "",
      );
      const emptyRadio = form.querySelector<HTMLInputElement>('input[type="radio"][value=""]:checked');
      if (emptyRadio) empty.push(emptyRadio);
      empty.forEach((el) => (el.disabled = true));
      setTimeout(() => empty.forEach((el) => (el.disabled = false)));
    };

    form.addEventListener("change", onChange);
    form.addEventListener("input", onInput);
    form.addEventListener("submit", onSubmit, { capture: true });
    return () => {
      clearTimeout(timer);
      form.removeEventListener("change", onChange);
      form.removeEventListener("input", onInput);
      form.removeEventListener("submit", onSubmit, { capture: true });
    };
  }, [formId]);

  return null;
}
