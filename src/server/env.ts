import "server-only";
import { z } from "zod";

// Variables de entorno leídas en un solo sitio y validadas. Las opcionales vacías cuentan como ausentes.
const empty = (v: unknown) => (v === "" ? undefined : v);

const schema = z.object({
  NEXT_PUBLIC_SITE_URL: z.preprocess(empty, z.url().default("http://localhost:3000")),
  RATE_LIMIT_SALT: z.preprocess(empty, z.string().min(16).optional()),
  TOKEN_SECRET: z.preprocess(empty, z.string().min(32).optional()),
  RESEND_API_KEY: z.preprocess(empty, z.string().optional()),
  EMAIL_FROM: z.preprocess(empty, z.string().optional()),
  ADMIN_EMAIL: z.preprocess(empty, z.email().optional()),
  ADMIN_PASSWORD_HASH: z.preprocess(empty, z.string().optional()),
  AI_PROVIDER: z.preprocess(empty, z.enum(["gemini", "groq"]).default("gemini")),
  GEMINI_API_KEY: z.preprocess(empty, z.string().optional()),
  GROQ_API_KEY: z.preprocess(empty, z.string().optional()),
  AI_MODEL: z.preprocess(empty, z.string().max(80).optional()),
  DATABASE_URL_ASSISTANT: z.preprocess(empty, z.string().optional()),
});

let cached: z.output<typeof schema> | undefined;

export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}

export function isProductionDeploy(): boolean {
  return Boolean(process.env.VERCEL) && process.env.VERCEL_ENV === "production";
}

const DEV_TOKEN_SECRET = "solo-para-desarrollo-no-sirve-en-produccion";

// Clave para firmar enlaces. En local vale una fija; desplegado, sin ella no arranca la función.
export function tokenSecret(): string {
  const secret = env().TOKEN_SECRET;
  if (secret) return secret;
  if (process.env.VERCEL) throw new Error("Falta TOKEN_SECRET en las variables de entorno.");
  return DEV_TOKEN_SECRET;
}
