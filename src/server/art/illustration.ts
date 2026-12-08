import { seccion } from "@/lib/secciones";

// Ilustraciones de producto hechas con SVG a partir del nombre.
// No son fotos ni pretenden serlo: son pegatinas sobre un fondo de neón del color
// de la sección, para que el catálogo tenga algo propio sin usar imágenes de nadie.
//
// Misma entrada → mismo dibujo (el nombre hace de semilla).

export type ArtInput = {
  name: string;
  topCategorySlug: string;
  categorySlug: string;
  rarity: "common" | "rare" | "epic";
  accent: string | null;
  view: 1 | 2;
};

const W = 400;
const H = 500;
const INK = "#1e1c18";
const PAPER = "#f3ecdc";

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10_000) / 10_000;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

// Una línea "a mano": un trazo con algo de temblor en el punto medio.
function wobblyLine(x1: number, y1: number, x2: number, y2: number, rand: () => number, w = 2) {
  const mx = (x1 + x2) / 2 + (rand() - 0.5) * 4;
  const my = (y1 + y2) / 2 + (rand() - 0.5) * 4;
  return `<path d="M${r1(x1)} ${r1(y1)} Q${r1(mx)} ${r1(my)} ${r1(x2)} ${r1(y2)}" stroke="${INK}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
}

function emblem(cx: number, cy: number, size: number, rand: () => number, accent: string) {
  const kind = Math.floor(rand() * 4);
  const parts: string[] = [];
  if (kind === 0) {
    // luna y estrellas
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${size}" fill="${accent}" opacity=".85"/>`);
    parts.push(`<circle cx="${r1(cx + size * 0.4)}" cy="${r1(cy - size * 0.2)}" r="${size}" fill="${PAPER}"/>`);
  } else if (kind === 1) {
    // rosa de los vientos
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const len = i % 2 ? size * 0.55 : size;
      parts.push(
        `<path d="M${cx} ${cy} L${r1(cx + Math.cos(a - 0.18) * len * 0.3)} ${r1(cy + Math.sin(a - 0.18) * len * 0.3)} L${r1(cx + Math.cos(a) * len)} ${r1(cy + Math.sin(a) * len)} Z" fill="${i % 2 ? INK : accent}"/>`,
      );
    }
  } else if (kind === 2) {
    // ojo / faro
    parts.push(`<path d="M${cx - size} ${cy} Q${cx} ${cy - size * 0.9} ${cx + size} ${cy} Q${cx} ${cy + size * 0.9} ${cx - size} ${cy} Z" fill="${accent}" stroke="${INK}" stroke-width="2"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r1(size * 0.32)}" fill="${INK}"/>`);
  } else {
    // engranaje
    const teeth = 8 + Math.floor(rand() * 4);
    for (let i = 0; i < teeth; i++) {
      const a = ((Math.PI * 2) / teeth) * i;
      parts.push(
        `<rect x="${r1(cx - size * 0.12)}" y="${r1(cy - size * 1.05)}" width="${r1(size * 0.24)}" height="${r1(size * 0.4)}" fill="${INK}" transform="rotate(${r1((a * 180) / Math.PI)} ${cx} ${cy})"/>`,
      );
    }
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r1(size * 0.78)}" fill="${accent}" stroke="${INK}" stroke-width="3"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r1(size * 0.25)}" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`);
  }
  return parts.join("");
}

function card(rand: () => number, accent: string) {
  const tilt = r1((rand() - 0.5) * 10);
  return `<g transform="rotate(${tilt} 200 250)">
    <rect x="95" y="80" width="210" height="300" rx="10" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
    <rect x="112" y="100" width="176" height="150" fill="${accent}" opacity=".18" stroke="${INK}" stroke-width="1.5"/>
    ${emblem(200, 175, 48, rand, accent)}
    ${wobblyLine(115, 275, 285, 275, rand, 1.5)}
    ${wobblyLine(115, 300, 255, 300, rand, 1.5)}
    ${wobblyLine(115, 320, 270, 320, rand, 1.5)}
    <circle cx="270" cy="355" r="10" fill="none" stroke="${INK}" stroke-width="2"/>
  </g>`;
}

function figure(rand: () => number, accent: string) {
  const lean = r1((rand() - 0.5) * 8);
  const kind = Math.floor(rand() * 5);
  const base = `<ellipse cx="200" cy="405" rx="110" ry="22" fill="${accent}" opacity=".3" stroke="${INK}" stroke-width="2.5"/>`;
  const eyes = (y: number) =>
    `<circle cx="188" cy="${y}" r="3.5" fill="${INK}"/><circle cx="212" cy="${y}" r="3.5" fill="${INK}"/>`;

  if (kind === 1) {
    // robot: cabeza cuadrada, antena y pecho con luz
    return `<g transform="rotate(${lean} 200 400)">${base}
      <rect x="148" y="250" width="104" height="145" rx="10" fill="${accent}" stroke="${INK}" stroke-width="3"/>
      <circle cx="200" cy="300" r="14" fill="${PAPER}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="160" y="170" width="80" height="72" rx="8" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
      <rect x="174" y="196" width="18" height="12" rx="2" fill="${INK}"/><rect x="208" y="196" width="18" height="12" rx="2" fill="${INK}"/>
      <path d="M200 170 V140" stroke="${INK}" stroke-width="3"/><circle cx="200" cy="134" r="8" fill="${accent}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="118" y="265" width="26" height="70" rx="10" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
      <rect x="256" y="265" width="26" height="70" rx="10" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
    </g>`;
  }
  if (kind === 2) {
    // mago: túnica larga y sombrero de punta
    return `<g transform="rotate(${lean} 200 400)">${base}
      <path d="M140 398 Q160 270 200 245 Q240 270 260 398 Z" fill="${accent}" stroke="${INK}" stroke-width="3"/>
      <circle cx="200" cy="215" r="34" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>${eyes(214)}
      <path d="M150 195 Q200 205 250 195 L212 90 Q205 80 196 92 Z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M140 197 Q200 215 260 197" fill="none" stroke="${INK}" stroke-width="4"/>
      <path d="M262 300 L300 160" stroke="${INK}" stroke-width="5"/><circle cx="302" cy="152" r="11" fill="${PAPER}" stroke="${INK}" stroke-width="2.5"/>
    </g>`;
  }
  if (kind === 3) {
    // gato: orejas, bigotes y cola
    return `<g transform="rotate(${lean} 200 400)">${base}
      <path d="M255 380 Q320 360 300 290" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
      <path d="M255 380 Q320 360 300 290" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>
      <path d="M150 395 Q150 285 200 265 Q250 285 250 395 Z" fill="${accent}" stroke="${INK}" stroke-width="3"/>
      <path d="M155 225 L160 160 L195 195 L205 195 L240 160 L245 225 Q245 270 200 270 Q155 270 155 225 Z" fill="${PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      ${eyes(222)}<path d="M195 238 L200 244 L205 238" fill="none" stroke="${INK}" stroke-width="2.5"/>
      <path d="M170 240 H140 M172 248 H145 M230 240 H260 M228 248 H255" stroke="${INK}" stroke-width="2"/>
    </g>`;
  }
  if (kind === 4) {
    // encapuchado: capucha en pico y ojos que brillan
    return `<g transform="rotate(${lean} 200 400)">${base}
      <path d="M135 398 Q150 250 200 170 Q250 250 265 398 Z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="200" cy="245" rx="30" ry="36" fill="${INK}"/>
      <circle cx="188" cy="244" r="4.5" fill="${PAPER}"/><circle cx="212" cy="244" r="4.5" fill="${PAPER}"/>
      ${wobblyLine(160, 320, 240, 320, rand, 3)}
    </g>`;
  }
  // el muñeco de siempre, con los brazos arriba
  const head = 34 + rand() * 14;
  return `<g transform="rotate(${lean} 200 400)">${base}
    <path d="M150 395 Q155 260 200 240 Q245 260 250 395 Z" fill="${accent}" stroke="${INK}" stroke-width="3"/>
    <circle cx="200" cy="${r1(240 - head)}" r="${r1(head)}" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
    ${eyes(r1(236 - head))}
    ${wobblyLine(160, 300, 115, 250 - rand() * 50, rand, 3)}
    ${wobblyLine(240, 300, 285, 260 - rand() * 60, rand, 3)}
  </g>`;
}

function merch(rand: () => number, accent: string, sub: string) {
  if (sub === "hogar") {
    return `<g>
      <path d="M130 170 h140 v170 q0 40 -40 40 h-60 q-40 0 -40 -40 Z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
      <path d="M270 200 q50 0 50 50 q0 50 -50 50" fill="none" stroke="${INK}" stroke-width="10"/>
      ${emblem(200, 270, 38, rand, accent)}
      ${wobblyLine(170, 150, 175, 110, rand)}${wobblyLine(200, 150, 205, 100, rand)}${wobblyLine(230, 150, 225, 115, rand)}
    </g>`;
  }
  if (sub === "posters-y-laminas") {
    return `<g transform="rotate(${r1((rand() - 0.5) * 6)} 200 250)">
      <rect x="90" y="70" width="220" height="320" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
      <rect x="110" y="90" width="180" height="230" fill="${accent}" opacity=".25"/>
      ${emblem(200, 200, 60, rand, accent)}
      ${wobblyLine(110, 350, 290, 350, rand, 2)}
      <circle cx="200" cy="62" r="7" fill="${INK}"/>
    </g>`;
  }
  return `<g>
    <path d="M140 120 L100 150 L120 200 L145 190 L145 390 L255 390 L255 190 L280 200 L300 150 L260 120 Q200 150 140 120 Z" fill="${PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${emblem(200, 250, 40, rand, accent)}
  </g>`;
}

function videogame(rand: () => number, accent: string, sub: string) {
  if (sub === "bandas-sonoras") {
    return `<g>
      <rect x="70" y="110" width="230" height="230" fill="${accent}" opacity=".35" stroke="${INK}" stroke-width="3"/>
      <circle cx="250" cy="225" r="112" fill="${INK}"/>
      ${[95, 80, 65].map((r) => `<circle cx="250" cy="225" r="${r}" fill="none" stroke="#3a352c" stroke-width="1.2"/>`).join("")}
      <circle cx="250" cy="225" r="34" fill="${accent}"/>
      <circle cx="250" cy="225" r="4" fill="${PAPER}"/>
      ${emblem(150, 190, 30, rand, accent)}
    </g>`;
  }
  return `<g transform="rotate(${r1((rand() - 0.5) * 6)} 200 250)">
    <rect x="110" y="70" width="190" height="300" rx="6" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
    <rect x="110" y="70" width="190" height="36" fill="${INK}"/>
    <rect x="128" y="125" width="154" height="170" fill="${accent}" opacity=".3"/>
    ${emblem(205, 210, 50, rand, accent)}
    ${wobblyLine(130, 320, 280, 320, rand, 2)}
    <rect x="90" y="300" width="70" height="90" rx="5" fill="${accent}" stroke="${INK}" stroke-width="3"/>
  </g>`;
}

function boardgame(rand: () => number, accent: string) {
  const d = 22 + rand() * 6;
  return `<g>
    <path d="M70 230 L200 170 L330 230 L200 290 Z" fill="${accent}" opacity=".55" stroke="${INK}" stroke-width="3"/>
    <path d="M70 230 L70 300 L200 360 L200 290 Z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
    <path d="M330 230 L330 300 L200 360 L200 290 Z" fill="#e4d8bf" stroke="${INK}" stroke-width="3"/>
    ${emblem(200, 230, 30, rand, PAPER)}
    <rect x="${r1(250 - d)}" y="${r1(380 - d)}" width="${r1(d * 2)}" height="${r1(d * 2)}" rx="6" fill="${PAPER}" stroke="${INK}" stroke-width="2.5" transform="rotate(${r1(rand() * 30)} 250 380)"/>
    <circle cx="250" cy="380" r="4" fill="${INK}"/>
    <rect x="110" y="355" width="38" height="38" rx="5" fill="${accent}" stroke="${INK}" stroke-width="2.5" transform="rotate(-14 129 374)"/>
  </g>`;
}

function accessory(rand: () => number, accent: string, sub: string) {
  if (sub === "dados") {
    return `<g>
      <path d="M200 110 L300 170 L300 300 L200 360 L100 300 L100 170 Z" fill="${accent}" opacity=".8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M200 110 L250 240 L150 240 Z M100 170 L150 240 M300 170 L250 240 M150 240 L200 360 L250 240" fill="none" stroke="${INK}" stroke-width="2"/>
      <path d="M100 300 L150 240 M300 300 L250 240" stroke="${INK}" stroke-width="2"/>
      <circle cx="200" cy="205" r="12" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>
    </g>`;
  }
  if (sub === "tapetes") {
    return `<g>
      <rect x="40" y="180" width="320" height="170" rx="14" fill="${accent}" opacity=".45" stroke="${INK}" stroke-width="3" transform="skewX(-8)"/>
      ${emblem(230, 265, 45, rand, PAPER)}
      ${wobblyLine(80, 210, 170, 205, rand)}${wobblyLine(80, 320, 160, 330, rand)}
    </g>`;
  }
  const n = 4 + Math.floor(rand() * 3);
  return `<g>${Array.from({ length: n }, (_, i) => {
    const off = i * 14;
    return `<rect x="${110 + off}" y="${90 + off}" width="180" height="250" rx="8" fill="${i === n - 1 ? PAPER : accent}" opacity="${i === n - 1 ? 1 : 0.35 + i * 0.1}" stroke="${INK}" stroke-width="2.5"/>`;
  }).join("")}
    ${emblem(110 + (n - 1) * 14 + 90, 90 + (n - 1) * 14 + 125, 40, rand, accent)}
  </g>`;
}

// fondo de noche: brillo del color de la sección, rayos de manga y una trama de puntos
function background(rand: () => number, neon: string, rarity: ArtInput["rarity"]) {
  const rays: string[] = [];
  const n = 18;
  const turn = rand() * Math.PI;
  for (let i = 0; i < n; i += 2) {
    const a1 = turn + (i / n) * Math.PI * 2;
    const a2 = turn + ((i + 1) / n) * Math.PI * 2;
    rays.push(
      `<path d="M200 230 L${r1(200 + Math.cos(a1) * 520)} ${r1(230 + Math.sin(a1) * 520)} L${r1(200 + Math.cos(a2) * 520)} ${r1(230 + Math.sin(a2) * 520)} Z"/>`,
    );
  }
  const sparkles: string[] = [];
  const count = rarity === "common" ? 4 : rarity === "rare" ? 9 : 14;
  for (let i = 0; i < count; i++) {
    const x = r1(30 + rand() * (W - 60));
    const y = r1(30 + rand() * (H - 60));
    const k = r1(3 + rand() * 6);
    sparkles.push(`<path d="M${x} ${r1(y - k)} Q${x} ${y} ${r1(x + k)} ${y} Q${x} ${y} ${x} ${r1(y + k)} Q${x} ${y} ${r1(x - k)} ${y} Q${x} ${y} ${x} ${r1(y - k)}Z"/>`);
  }
  const holo =
    rarity === "epic"
      ? `<rect width="${W}" height="${H}" fill="url(#holo)" opacity=".16" style="mix-blend-mode:screen"/>`
      : "";
  return `<defs>
    <radialGradient id="brillo" cx=".5" cy=".46" r=".62">
      <stop offset="0" stop-color="${neon}" stop-opacity=".75"/>
      <stop offset=".55" stop-color="${neon}" stop-opacity=".12"/>
      <stop offset="1" stop-color="${neon}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="noche" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1d1736"/>
      <stop offset="1" stop-color="#0b0912"/>
    </linearGradient>
    <linearGradient id="holo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff4fa3"/><stop offset=".25" stop-color="#ffd23d"/>
      <stop offset=".5" stop-color="#4dff9e"/><stop offset=".75" stop-color="#3dd8ff"/>
      <stop offset="1" stop-color="#b57bff"/>
    </linearGradient>
    <pattern id="trama" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="1.6" fill="${neon}" opacity=".35"/>
    </pattern>
    <linearGradient id="fundido" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="abajo"><rect width="${W}" height="${H}" fill="url(#fundido)"/></mask>
    <filter id="pegatina" x="-25%" y="-25%" width="150%" height="150%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="7" result="grueso"/>
      <feFlood flood-color="#ffffff"/>
      <feComposite in2="grueso" operator="in" result="borde"/>
      <feGaussianBlur in="grueso" stdDeviation="14" result="difuso"/>
      <feFlood flood-color="${neon}" flood-opacity=".95"/>
      <feComposite in2="difuso" operator="in" result="halo"/>
      <feMerge><feMergeNode in="halo"/><feMergeNode in="borde"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#noche)"/>
  <g fill="${neon}" opacity=".08">${rays.join("")}</g>
  <rect width="${W}" height="${H}" fill="url(#brillo)"/>
  <rect width="${W}" height="${H}" fill="url(#trama)" mask="url(#abajo)"/>
  ${holo}
  <g fill="#ffffff" opacity=".8">${sparkles.join("")}</g>`;
}

export function renderIllustration(input: ArtInput): string {
  const rand = rng(hash(`${input.name}#${input.view}`));
  const neon = seccion(input.topCategorySlug).neon;
  const accent = input.accent ?? neon;

  let subject: string;
  switch (input.topCategorySlug) {
    case "cartas":
      subject = card(rand, accent);
      break;
    case "figuras":
      subject = figure(rand, accent);
      break;
    case "merch-anime":
      subject = merch(rand, accent, input.categorySlug);
      break;
    case "videojuegos":
      subject = videogame(rand, accent, input.categorySlug);
      break;
    case "juegos-de-mesa":
      subject = boardgame(rand, accent);
      break;
    default:
      subject = accessory(rand, accent, input.categorySlug);
  }

  // la vista 2 es un "detalle": el mismo dibujo ampliado y desplazado
  const zoom =
    input.view === 2
      ? `transform="translate(${r1(-120 - rand() * 120)} ${r1(-140 - rand() * 120)}) scale(1.9)"`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
  ${background(rand, neon, input.rarity)}
  <g ${zoom}><g filter="url(#pegatina)">${subject}</g></g>
</svg>`;
}
