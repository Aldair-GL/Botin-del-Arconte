import "server-only";
import { MAX_OUTPUT_TOKENS, postJson, type Provider } from "./types";

type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
type Message =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

function parseArgs(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined; // la validación de la herramienta lo rechazará
  }
}

// Groq habla el formato de OpenAI (chat/completions con tools).
export function groqProvider(apiKey: string, model: string): Provider {
  return {
    name: "groq",
    async reply({ system, history, tools, runTool, maxRounds }) {
      const messages: Message[] = [
        { role: "system", content: system },
        ...history.map((t): Message => ({ role: t.role, content: t.text })),
      ];
      const specs = tools.map((t) => ({ type: "function", function: t }));

      for (let round = 0; round <= maxRounds; round++) {
        const data = (await postJson(
          "https://api.groq.com/openai/v1/chat/completions",
          { authorization: `Bearer ${apiKey}` },
          {
            model,
            messages,
            tools: specs,
            tool_choice: round < maxRounds ? "auto" : "none",
            max_tokens: MAX_OUTPUT_TOKENS,
            temperature: 0.4,
          },
          "Groq",
        )) as { choices?: { message?: { content?: string | null; tool_calls?: ToolCall[] } }[] };

        const msg = data.choices?.[0]?.message;
        const calls = msg?.tool_calls ?? [];
        if (calls.length === 0) return (msg?.content ?? "").trim();

        messages.push({ role: "assistant", content: msg?.content ?? null, tool_calls: calls });
        for (const c of calls.slice(0, 4)) {
          const result = await runTool(c.function.name, parseArgs(c.function.arguments));
          messages.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(result) });
        }
      }
      return "";
    },
  };
}
