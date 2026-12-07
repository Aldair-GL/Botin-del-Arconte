// Ilustraciones de producto hechas con SVG a partir del nombre.
// No son fotos ni pretenden serlo: son "bocetos de tinta" del taller, para que
// el catálogo tenga algo propio que enseñar sin usar imágenes de nadie.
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
  const head = 34 + rand() * 14;
  const lean = r1((rand() - 0.5) * 8);
  return `<g transform="rotate(${lean} 200 400)">
    <ellipse cx="200" cy="405" rx="110" ry="22" fill="${accent}" opacity=".3" stroke="${INK}" stroke-width="2.5"/>
    <path d="M150 395 Q155 260 200 240 Q245 260 250 395 Z" fill="${accent}" stroke="${INK}" stroke-width="3"/>
    <circle cx="200" cy="${r1(240 - head)}" r="${r1(head)}" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
    <circle cx="${r1(188)}" cy="${r1(236 - head)}" r="3.5" fill="${INK}"/>
    <circle cx="${r1(212)}" cy="${r1(236 - head)}" r="3.5" fill="${INK}"/>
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

function background(rand: () => number, accent: string) {
  const dots: string[] = [];
  for (let i = 0; i < 26; i++) {
    dots.push(
      `<circle cx="${r1(rand() * W)}" cy="${r1(rand() * H)}" r="${r1(0.8 + rand() * 1.6)}" fill="${INK}" opacity="${r1(0.08 + rand() * 0.12)}"/>`,
    );
  }
  return `<rect width="${W}" height="${H}" fill="${PAPER}"/>
    <rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="${accent}" stroke-width="1" opacity=".5"/>
    ${dots.join("")}`;
}

export function renderIllustration(input: ArtInput): string {
  const rand = rng(hash(`${input.name}#${input.view}`));
  const accent = input.accent ?? "#7a6a3a";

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
  ${background(rand, accent)}
  <g ${zoom}>${subject}</g>
</svg>`;
}
