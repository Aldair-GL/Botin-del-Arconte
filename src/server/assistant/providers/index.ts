import "server-only";
import { env } from "@/server/env";
import { geminiProvider } from "./gemini";
import { groqProvider } from "./groq";
import type { Provider } from "./types";

const DEFAULT_MODEL = { gemini: "gemini-3.5-flash-lite", groq: "openai/gpt-oss-20b" } as const;

// null = no hay clave para el proveedor elegido: el chat funciona en modo guiado.
export function getProvider(): Provider | null {
  const e = env();
  const model = e.AI_MODEL ?? DEFAULT_MODEL[e.AI_PROVIDER];
  if (e.AI_PROVIDER === "groq") return e.GROQ_API_KEY ? groqProvider(e.GROQ_API_KEY, model) : null;
  return e.GEMINI_API_KEY ? geminiProvider(e.GEMINI_API_KEY, model) : null;
}
