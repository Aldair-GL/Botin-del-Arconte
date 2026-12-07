import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Ese correo no parece válido").max(120));

export const passwordSchema = z
  .string()
  .min(10, "Mínimo 10 caracteres")
  .max(128, "Máximo 128 caracteres")
  .refine((p) => p.trim().length >= 10, "Mínimo 10 caracteres sin contar espacios");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "¿Cómo te llamamos?").max(60, "Máximo 60 caracteres"),
  email,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Escribe la contraseña").max(128),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z.object({ token: z.string(), password: passwordSchema });

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Ponle un nombre (Casa, Trabajo…)").max(30),
  fullName: z.string().trim().min(1, "Rellena este campo").max(80),
  line1: z.string().trim().min(1, "Rellena este campo").max(120),
  line2: z.string().trim().max(60).optional().transform((v) => v || null),
  city: z.string().trim().min(1, "Rellena este campo").max(60),
  province: z.string().trim().min(1, "Rellena este campo").max(60),
  postalCode: z
    .string()
    .trim()
    .regex(/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/, "Código postal de 5 cifras (España)"),
});

export type AddressInput = z.output<typeof addressSchema>;
