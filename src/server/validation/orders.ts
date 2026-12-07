import { z } from "zod";
import { MAX_UNITS_PER_LINE } from "@/server/services/pricing";

const text = (max: number) => z.string().trim().min(1, "Rellena este campo").max(max, `Máximo ${max} caracteres`);

export const cartLineSchema = z.object({
  variantId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(0).max(MAX_UNITS_PER_LINE),
});

export const cartIdSchema = z.uuid();

export const checkoutSchema = z.object({
  fullName: text(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Ese correo no parece válido").max(120)),
  line1: text(120),
  line2: z.string().trim().max(60).optional().transform((v) => v || null),
  city: text(60),
  province: text(60),
  postalCode: z
    .string()
    .trim()
    .regex(/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/, "Código postal de 5 cifras (España)"),
  // casilla obligatoria: que quede claro que no se cobra nada
  simulation: z.literal(["on", "true", true], { error: "Marca la casilla para confirmar que es una simulación" }),
});

export type CheckoutInput = z.output<typeof checkoutSchema>;

export const orderLookupSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^BA-[2-9A-HJKMNP-Z]{6}$/, "El código tiene este aspecto: BA-7K3QXM"),
  email: z.string().trim().toLowerCase().pipe(z.email("Ese correo no parece válido")),
});

// Convierte los errores de Zod en { campo: mensaje } para pintarlos junto a cada input.
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export const reservationSchema = z.object({
  variantId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1, "Mínimo 1").max(5, "Máximo 5 por reserva"),
  fullName: text(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Ese correo no parece válido").max(120)),
});

export type ReservationInput = z.output<typeof reservationSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Ese correo no parece válido").max(120)),
  interests: z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).max(12).default([]),
});
