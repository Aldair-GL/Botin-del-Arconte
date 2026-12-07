"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import styles from "./Assistant.module.css";

type Message = { from: "me" | "shop"; text: string };

const MAX = 500;
const STORAGE = "botin-asistente";

// Convierte las rutas internas que da el asistente en enlaces. Solo rutas de esta web:
// el texto del modelo nunca se pinta como HTML.
const PATH = /(\/(?:producto\/[a-z0-9-]+|tienda(?:\/[a-z0-9-]+)?|pedido|carrito))(?![\w/-])/g;

function Linked({ text }: { text: string }) {
  const parts = text.split(PATH);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Link key={i} href={part}>
            {part}
          </Link>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function AssistantWidget({ mode, suggestions }: { mode: "ai" | "guided"; suggestions: string[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (conversationId) sessionStorage.setItem(STORAGE, JSON.stringify({ id: conversationId, messages: messages.slice(-30) }));
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end" });
  }, [messages, conversationId]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (pathname.startsWith("/admin")) return null;

  // la charla dura lo que dura la pestaña: se recupera al abrir el panel
  function toggle() {
    if (!open && messages.length === 0) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE) ?? "null") as { id: string; messages: Message[] } | null;
        if (saved) {
          setConversationId(saved.id);
          setMessages(saved.messages.slice(-30));
        }
      } catch {
        sessionStorage.removeItem(STORAGE);
      }
    }
    setOpen((o) => !o);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setError(null);
    setMessages((m) => [...m, { from: "me", text: message }]);
    setDraft("");
    try {
      const res = await fetch("/api/asistente", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId, message }),
      });
      const data = (await res.json()) as { reply?: string; conversationId?: string; error?: string };
      if (!res.ok || !data.reply) throw new Error(data.error ?? "No he podido contestar. Prueba otra vez.");
      setConversationId(data.conversationId ?? null);
      setMessages((m) => [...m, { from: "shop", text: data.reply! }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No he podido contestar.");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function restart() {
    sessionStorage.removeItem(STORAGE);
    setMessages([]);
    setConversationId(null);
    setError(null);
  }

  return (
    <div className={styles.caja}>
      {open && (
        <section id={panelId} className={styles.panel} aria-labelledby={`${panelId}-titulo`} onKeyDown={(e) => {
            // al cerrar con Escape el foco vuelve al botón, no se pierde en la página
            if (e.key === "Escape") {
              setOpen(false);
              toggleRef.current?.focus();
            }
          }}>
          <header className={styles.cabecera}>
            <h2 id={`${panelId}-titulo`}>Pregunta en el mostrador</h2>
            {messages.length > 0 && (
              <button type="button" className={styles.enlace} onClick={restart}>
                Empezar de nuevo
              </button>
            )}
          </header>
          <p className={styles.nota}>
            {mode === "ai"
              ? "Contesta una IA con datos de la tienda; puede equivocarse. No escribas datos personales: para un pedido basta el código y tu correo."
              : "Modo sencillo, sin IA: busco en el catálogo y miro pedidos y reservas."}
          </p>

          <ol ref={listRef} className={styles.mensajes} aria-live="polite">
            {messages.map((m, i) => (
              <li key={i} data-de={m.from}>
                <span className="visualmente-oculto">{m.from === "me" ? "Tú:" : "Tienda:"} </span>
                <Linked text={m.text} />
              </li>
            ))}
            {busy && (
              <li data-de="shop" className={styles.pensando}>
                Buscando en las estanterías…
              </li>
            )}
          </ol>

          {messages.length === 0 && (
            <ul role="list" className={styles.sugerencias} aria-label="Preguntas de ejemplo">
              {suggestions.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => send(s)} disabled={busy}>
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <form
            className={styles.formulario}
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
          >
            <label htmlFor={`${panelId}-texto`} className="visualmente-oculto">
              Tu pregunta
            </label>
            <textarea
              id={`${panelId}-texto`}
              ref={inputRef}
              value={draft}
              maxLength={MAX}
              rows={2}
              placeholder="¿Tenéis dados metálicos?"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(draft);
                }
              }}
            />
            <div className={styles.pie}>
              <span aria-live="polite" className={styles.contador}>
                {draft.length > MAX - 80 ? `${MAX - draft.length} caracteres` : ""}
              </span>
              <button type="submit" className={styles.enviar} disabled={busy || !draft.trim()}>
                Enviar
              </button>
            </div>
          </form>
        </section>
      )}
      <button
        ref={toggleRef}
        type="button"
        className={styles.abrir}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
      >
        {open ? "Cerrar" : "¿Te ayudo a buscar?"}
      </button>
    </div>
  );
}
