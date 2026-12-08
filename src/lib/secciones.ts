// Lo visual de cada sección: su foto de ambiente y su color de neón.
// Los slugs son los de las categorías principales del seed.

export type Seccion = {
  foto: string;
  // el mismo color que --neon-<slug> en tokens.css, para el SVG de los productos
  neon: string;
  // texto corto para las baldosas de la portada
  gancho: string;
};

const SECCIONES: Record<string, Seccion> = {
  cartas: { foto: "/fotos/cartas.webp", neon: "#b57bff", gancho: "Sobres, cajas y sueltas" },
  figuras: { foto: "/fotos/miniaturas.webp", neon: "#ff8a3d", gancho: "Para la estantería" },
  "merch-anime": { foto: "/fotos/manga.webp", neon: "#ff4fa3", gancho: "Camisetas, tazas, láminas" },
  videojuegos: { foto: "/fotos/mando.webp", neon: "#4dff9e", gancho: "Ediciones y bandas sonoras" },
  "juegos-de-mesa": { foto: "/fotos/mesa.webp", neon: "#ffd23d", gancho: "Para la noche de los viernes" },
  accesorios: { foto: "/fotos/bolsa-dados.webp", neon: "#3dd8ff", gancho: "Dados, fundas y tapetes" },
};

const POR_DEFECTO: Seccion = { foto: "/fotos/dados.webp", neon: "#ffd23d", gancho: "" };

export function seccion(slug: string | null | undefined): Seccion {
  return (slug && SECCIONES[slug]) || POR_DEFECTO;
}
