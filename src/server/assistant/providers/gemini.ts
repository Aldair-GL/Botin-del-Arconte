import "server-only";
import { MAX_OUTPUT_TOKENS, postJson, type Provider } from "./types";

type Part = { text?: string; thought?: boolean; functionCall?: { name: string; args?: unknown }; [k: string]: unknown };
type Content = { role: "user" | "model"; parts: Part[] };

// API REST de Gemini (generateContent). Las partes que devuelve el modelo se reenvían tal
// cual en la siguiente vuelta: los modelos 3.x adjuntan una firma que hay que conservar.
export function geminiProvider(apiKey: string, model: string): Provider {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  return {
    name: "gemini",
    async reply({ system, history, tools, runTool, maxRounds }) {
      const contents: Content[] = history.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.text }] }));
      const declarations = tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.parameters }));

      for (let round = 0; round <= maxRounds; round++) {
        const data = (await postJson(
          url,
          { "x-goog-api-key": apiKey },
          {
            systemInstruction: { parts: [{ text: system }] },
            contents,
            tools: [{ functionDeclarations: declarations }],
            // en la última vuelta ya no se le deja pedir más consultas: tiene que contestar
            toolConfig: { functionCallingConfig: { mode: round < maxRounds ? "AUTO" : "NONE" } },
            generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS, temperature: 0.4 },
          },
          "Gemini",
        )) as { candidates?: { content?: Content }[] };

        const content = data.candidates?.[0]?.content;
        const parts = content?.parts ?? [];
        const calls = parts.filter((p) => p.functionCall);
        if (calls.length === 0 || !content) {
          return parts
            .filter((p) => !p.thought)
            .map((p) => p.text ?? "")
            .join("")
            .trim();
        }

        contents.push({ role: "model", parts });
        const responses: Part[] = [];
        for (const p of calls.slice(0, 4)) {
          const result = await runTool(p.functionCall!.name, p.functionCall!.args);
          responses.push({ functionResponse: { name: p.functionCall!.name, response: result } });
        }
        contents.push({ role: "user", parts: responses });
      }
      return "";
    },
  };
}
