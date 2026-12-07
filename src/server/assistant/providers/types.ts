import type { ToolSpec } from "../tools";

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type ProviderInput = {
  system: string;
  history: ChatTurn[]; // termina con el mensaje nuevo de la persona
  tools: ToolSpec[];
  runTool: (name: string, args: unknown) => Promise<Record<string, unknown>>;
  maxRounds: number;
};

export type Provider = { name: "gemini" | "groq"; reply: (input: ProviderInput) => Promise<string> };

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export const TIMEOUT_MS = 20_000;
export const MAX_OUTPUT_TOKENS = 1_024;

export async function postJson(url: string, headers: Record<string, string>, body: unknown, label: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new ProviderError(`${label}: ${err instanceof Error ? err.message : "sin respuesta"}`);
  }
  // el cuerpo de error no se registra entero: a veces repite lo que se le mandó
  if (!res.ok) throw new ProviderError(`${label}: HTTP ${res.status}`, res.status);
  return res.json();
}
