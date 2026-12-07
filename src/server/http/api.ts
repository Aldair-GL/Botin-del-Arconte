import "server-only";
import { unstable_rethrow } from "next/navigation";
import { DomainError, httpStatusFor, publicMessage } from "@/server/errors";

// Utilidades para que los route handlers se queden en tres líneas.

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function errorResponse(err: unknown) {
  // los errores internos de Next (salir del prerender, redirect…) tienen que seguir su camino
  unstable_rethrow(err);
  const status = httpStatusFor(err);
  if (status === 500) console.error(err);
  return json({ error: publicMessage(err) }, status);
}

// Defensa contra CSRF en la API: solo JSON (un formulario de otra web no puede mandarlo
// sin preflight) y, si el navegador manda Origin, tiene que ser el nuestro.
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) {
    throw new DomainError("not_allowed", "Origen no permitido.");
  }
}

export function assertSameOriginJson(req: Request) {
  const type = req.headers.get("content-type") ?? "";
  if (!type.startsWith("application/json")) {
    throw new DomainError("invalid", "Esta ruta solo acepta JSON.");
  }
  assertSameOrigin(req);
}

export async function readJson(req: Request, maxBytes = 8_000): Promise<unknown> {
  const body = await req.text();
  if (body.length > maxBytes) throw new DomainError("invalid", "Petición demasiado grande.");
  try {
    return JSON.parse(body);
  } catch {
    throw new DomainError("invalid", "El cuerpo no es JSON válido.");
  }
}

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export function setCookieHeader(name: string, value: string, opts: { maxAge: number; secure: boolean }) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${opts.maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
    opts.secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}
