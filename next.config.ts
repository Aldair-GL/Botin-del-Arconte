import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// CSP sin nonces: con Cache Components las páginas tienen una parte estática y un nonce
// obligaría a renderizarlo todo en cada visita (lo explica la guía de CSP de Next).
// El precio es 'unsafe-inline' en scripts, que Next necesita para sus scripts en línea.
// Todo lo demás se queda en 'self': no se carga nada de fuera (las fuentes van empaquetadas
// con next/font y las llamadas a la IA salen del servidor, no del navegador).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // en local se sirve por http; solo en Vercel se fuerza https
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // 50 para las fotos de fondo (van tapadas por un degradado oscuro), 75 para el resto
  images: { qualities: [50, 75] },
  // PGlite carga su WASM y sus extensiones desde su propia carpeta; si Next lo empaqueta, no las encuentra
  serverExternalPackages: ["@electric-sql/pglite", "@node-rs/argon2"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
