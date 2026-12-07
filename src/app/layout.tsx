import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Atkinson_Hyperlegible_Next, Martian_Mono, Young_Serif } from "next/font/google";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { AvisoDemo } from "@/components/aviso-demo/AvisoDemo";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { assistantMode, GUIDED_SUGGESTIONS } from "@/server/assistant/service";
import "./globals.css";

const titular = Young_Serif({
  variable: "--font-young-serif",
  subsets: ["latin"],
  weight: "400",
});

const texto = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  // next/font no tiene métricas de esta fuente para el fallback; mejor no inventarlas
  adjustFontFallback: false,
});

const numeros = Martian_Mono({
  variable: "--font-martian",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "El Botín del Arconte · cartas, figuras y juegos de mesa",
    template: "%s · El Botín del Arconte",
  },
  description:
    "Tienda de demostración: cartas coleccionables, figuras, merchandising y juegos de mesa de universos inventados. No se vende nada de verdad.",
  openGraph: { type: "website", locale: "es_ES", siteName: "El Botín del Arconte" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#efe6d2" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1915" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${titular.variable} ${texto.variable} ${numeros.variable}`}>
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <AvisoDemo />
        <Header />
        {children}
        <Footer />
        {/* lee la ruta (para no salir en /admin): con Cache Components eso va dentro de Suspense */}
        <Suspense fallback={null}>
          <AssistantWidget mode={assistantMode()} suggestions={GUIDED_SUGGESTIONS} />
        </Suspense>
      </body>
    </html>
  );
}
