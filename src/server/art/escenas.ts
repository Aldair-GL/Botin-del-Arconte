// Una escena por universo: es "el arte de la caja" que luego se pinta dentro de sobres,
// cajas, cartas, tazas o pósters. Se dibuja en un rectángulo de w×h empezando en (0,0);
// quien la usa la recorta y la coloca. `id` hace únicos los degradados dentro del SVG.

import { darken, lighten, mix, pick, r1, type Rand } from "./kit";

export type Escena = (o: { w: number; h: number; rand: Rand; accent: string; neon: string; id: string }) => string;

function stars(rand: Rand, w: number, h: number, n: number, color = "#ffffff") {
  let out = "";
  for (let i = 0; i < n; i++) {
    out += `<circle cx="${r1(rand() * w)}" cy="${r1(rand() * h)}" r="${r1(0.5 + rand() * 1.4)}" fill="${color}" opacity="${r1(0.4 + rand() * 0.6)}"/>`;
  }
  return out;
}

function sky(id: string, top: string, bottom: string, w: number, h: number) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#${id})"/>`;
}

// línea de olas o colinas a lo ancho
function ridge(rand: Rand, w: number, y: number, amp: number, steps: number, h: number) {
  let d = `M0 ${r1(y)}`;
  const dx = w / steps;
  for (let i = 0; i < steps; i++) {
    const x1 = i * dx + dx / 2;
    const x2 = (i + 1) * dx;
    d += ` Q${r1(x1)} ${r1(y - amp * (0.4 + rand()))} ${r1(x2)} ${r1(y + (rand() - 0.5) * amp * 0.6)}`;
  }
  return `${d} L${w} ${h} L0 ${h} Z`;
}

// ── Los Nueve Faros: mar de noche, luna y un faro barriendo la niebla ──
const faros: Escena = ({ w, h, rand, accent, id }) => {
  const fx = w * (0.62 + rand() * 0.2);
  const base = h * 0.72;
  const tw = w * 0.11;
  const th = h * 0.42;
  const stripes = [0.25, 0.5, 0.75]
    .map((t) => `<path d="M${r1(fx - tw / 2 + tw * 0.08 * t)} ${r1(base - th * t)} h${r1(tw * (1 - 0.16 * t))} v${r1(th * 0.09)} h${r1(-tw * (1 - 0.16 * t))}Z" fill="#c8323c"/>`)
    .join("");
  return `${sky(`${id}c`, "#0a1030", mix("#2a3f7a", accent, 0.4), w, h)}
    ${stars(rand, w, h * 0.6, 40)}
    <circle cx="${r1(w * 0.22)}" cy="${r1(h * 0.2)}" r="${r1(w * 0.09)}" fill="#fff6d8"/>
    <circle cx="${r1(w * 0.22)}" cy="${r1(h * 0.2)}" r="${r1(w * 0.16)}" fill="#fff6d8" opacity=".12"/>
    <path d="M${r1(fx)} ${r1(base - th - 8)} L${r1(-w * 0.2)} ${r1(h * 0.2)} L${r1(-w * 0.2)} ${r1(h * 0.55)} Z" fill="#ffe9a0" opacity=".22"/>
    <path d="M${r1(fx)} ${r1(base - th - 8)} L${r1(w * 1.3)} ${r1(h * 0.1)} L${r1(w * 1.3)} ${r1(h * 0.4)} Z" fill="#ffe9a0" opacity=".14"/>
    <path d="${ridge(rand, w, base + 6, 10, 6, h)}" fill="#1b2244"/>
    <path d="M${r1(fx - tw * 0.6)} ${r1(base + 4)} L${r1(fx - tw / 2)} ${r1(base - th)} L${r1(fx + tw / 2)} ${r1(base - th)} L${r1(fx + tw * 0.6)} ${r1(base + 4)} Z" fill="#f1ece2"/>
    ${stripes}
    <rect x="${r1(fx - tw * 0.42)}" y="${r1(base - th - 22)}" width="${r1(tw * 0.84)}" height="22" fill="#ffe27a"/>
    <path d="M${r1(fx - tw * 0.6)} ${r1(base - th - 22)} L${r1(fx)} ${r1(base - th - 44)} L${r1(fx + tw * 0.6)} ${r1(base - th - 22)} Z" fill="#2a2e44"/>
    <path d="${ridge(rand, w, base + 26, 12, 7, h)}" fill="${mix("#1f3b6e", accent, 0.3)}"/>
    <path d="${ridge(rand, w, base + 50, 14, 5, h)}" fill="${darken(mix("#1f3b6e", accent, 0.3), 0.35)}"/>
    <path d="M${r1(w * 0.1)} ${r1(base + 40)} q12 -6 24 0 M${r1(w * 0.45)} ${r1(base + 62)} q14 -7 28 0" stroke="#ffffff" stroke-width="2" fill="none" opacity=".35"/>`;
};

// ── Mecha Kōbō Ōmori: atardecer retro, ciudad y un robot gigante asomando ──
const mecha: Escena = ({ w, h, rand, accent, id }) => {
  const sunY = h * 0.42;
  const sunR = w * 0.26;
  const bars = [0, 1, 2, 3, 4]
    .map((i) => `<rect x="${r1(w / 2 - sunR)}" y="${r1(sunY + i * sunR * 0.17)}" width="${r1(sunR * 2)}" height="${r1(3 + i * 1.5)}" fill="${mix("#ff7a3d", "#7a2a8c", 0.6)}"/>`)
    .join("");
  let city = "";
  let x = 0;
  while (x < w) {
    const bw = w * (0.06 + rand() * 0.08);
    const bh = h * (0.12 + rand() * 0.22);
    city += `<rect x="${r1(x)}" y="${r1(h * 0.78 - bh)}" width="${r1(bw)}" height="${r1(bh + h)}" fill="#1a1030"/>`;
    for (let j = 0; j < 4; j++) {
      if (rand() > 0.5) city += `<rect x="${r1(x + bw * 0.25 + rand() * bw * 0.4)}" y="${r1(h * 0.78 - bh + 6 + j * 10)}" width="3" height="4" fill="#ffcf5a"/>`;
    }
    x += bw + 2;
  }
  const rx = w * (0.3 + rand() * 0.4);
  return `${sky(`${id}c`, "#2b0f4a", "#ff8a4c", w, h)}
    <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ff4f7a"/></linearGradient></defs>
    <circle cx="${r1(w / 2)}" cy="${r1(sunY)}" r="${r1(sunR)}" fill="url(#${id}s)"/>
    ${bars}
    <g transform="translate(${r1(rx)} ${r1(h * 0.3)})">
      <path d="M-46 120 L-40 20 Q0 -6 40 20 L46 120 Z" fill="${darken(accent, 0.55)}"/>
      <rect x="-26" y="-28" width="52" height="44" rx="6" fill="${darken(accent, 0.45)}"/>
      <path d="M-18 -10 h14 v6 h-14z M4 -10 h14 v6 h-14z" fill="#7dfcff"/>
      <rect x="-18" y="-10" width="36" height="6" fill="#7dfcff" opacity=".35"/>
      <path d="M-26 -28 L-34 -52 L-18 -30 M26 -28 L34 -52 L18 -30" stroke="${darken(accent, 0.45)}" stroke-width="5" fill="none"/>
      <path d="M-46 40 L-80 90 M46 40 L80 70" stroke="${darken(accent, 0.55)}" stroke-width="16" stroke-linecap="round"/>
    </g>
    ${city}
    <path d="M0 ${r1(h * 0.78)} H${w} V${h} H0Z" fill="#12081f"/>
    ${[0, 1, 2, 3, 4, 5]
      .map((i) => `<path d="M0 ${r1(h * 0.8 + i * i * 3)} H${w}" stroke="#ff4fa3" stroke-width="1" opacity="${r1(0.5 - i * 0.06)}"/>`)
      .join("")}`;
};

// ── Crónicas de Vellum: un mapa en pergamino con montañas, ruta y rosa de los vientos ──
const vellum: Escena = ({ w, h, rand, accent, id }) => {
  const ink = darken(accent, 0.55);
  let mountains = "";
  for (let i = 0; i < 7; i++) {
    const mx = w * (0.1 + rand() * 0.55);
    const my = h * (0.25 + rand() * 0.35);
    const s = 14 + rand() * 16;
    mountains += `<path d="M${r1(mx - s)} ${r1(my)} L${r1(mx)} ${r1(my - s * 1.3)} L${r1(mx + s)} ${r1(my)}" fill="${lighten(accent, 0.55)}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M${r1(mx)} ${r1(my - s * 1.3)} L${r1(mx + s * 0.3)} ${r1(my)}" stroke="${ink}" stroke-width="1" opacity=".6"/>`;
  }
  const cx = w * 0.78;
  const cy = h * 0.24;
  const rose = [0, 1, 2, 3, 4, 5, 6, 7]
    .map((i) => {
      const a = (Math.PI / 4) * i;
      const len = i % 2 ? 14 : 30;
      return `<path d="M${r1(cx)} ${r1(cy)} L${r1(cx + Math.cos(a - 0.2) * 7)} ${r1(cy + Math.sin(a - 0.2) * 7)} L${r1(cx + Math.cos(a) * len)} ${r1(cy + Math.sin(a) * len)} L${r1(cx + Math.cos(a + 0.2) * 7)} ${r1(cy + Math.sin(a + 0.2) * 7)}Z" fill="${i % 2 ? lighten(accent, 0.3) : ink}"/>`;
    })
    .join("");
  return `${sky(`${id}c`, "#f2e2b8", "#d9bf86", w, h)}
    <path d="M${r1(w * 0.55)} ${r1(h)} Q${r1(w * 0.7)} ${r1(h * 0.62)} ${r1(w)} ${r1(h * 0.58)} V${h}Z" fill="${mix("#5fa3b8", accent, 0.3)}" opacity=".75"/>
    <path d="M${r1(w * 0.55)} ${r1(h)} Q${r1(w * 0.7)} ${r1(h * 0.62)} ${r1(w)} ${r1(h * 0.58)}" stroke="${ink}" stroke-width="2.5" fill="none"/>
    ${mountains}
    <path d="M${r1(w * 0.08)} ${r1(h * 0.85)} C${r1(w * 0.3)} ${r1(h * 0.7)} ${r1(w * 0.2)} ${r1(h * 0.45)} ${r1(w * 0.45)} ${r1(h * 0.4)} S${r1(w * 0.6)} ${r1(h * 0.65)} ${r1(w * 0.72)} ${r1(h * 0.5)}" stroke="#a8322a" stroke-width="2.5" stroke-dasharray="6 6" fill="none"/>
    <path d="M${r1(w * 0.72 - 8)} ${r1(h * 0.5 - 8)} l16 16 m0 -16 l-16 16" stroke="#a8322a" stroke-width="4" stroke-linecap="round"/>
    ${rose}
    <circle cx="${r1(cx)}" cy="${r1(cy)}" r="34" fill="none" stroke="${ink}" stroke-width="1.5"/>
    <rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="none" stroke="${ink}" stroke-width="2" opacity=".5"/>`;
};

// ── Bestiario de Bolsillo: bosque de noche, setas y ojos en la maleza ──
const bestiario: Escena = ({ w, h, rand, accent, id }) => {
  let trees = "";
  for (let i = 0; i < 6; i++) {
    const tx = (i / 5) * w + (rand() - 0.5) * 30;
    const th = h * (0.4 + rand() * 0.3);
    trees += `<path d="M${r1(tx)} ${r1(h * 0.8 - th)} L${r1(tx - 34)} ${r1(h * 0.8)} L${r1(tx + 34)} ${r1(h * 0.8)}Z" fill="${darken(mix("#1f4a35", accent, 0.3), 0.3 + rand() * 0.3)}"/>`;
  }
  let flies = "";
  for (let i = 0; i < 14; i++) {
    const fx = rand() * w;
    const fy = h * (0.3 + rand() * 0.5);
    flies += `<circle cx="${r1(fx)}" cy="${r1(fy)}" r="5" fill="#d8ff7a" opacity=".25"/><circle cx="${r1(fx)}" cy="${r1(fy)}" r="1.8" fill="#f4ffc9"/>`;
  }
  const mush = (x: number, s: number) =>
    `<rect x="${r1(x - s * 0.18)}" y="${r1(h * 0.86 - s * 0.7)}" width="${r1(s * 0.36)}" height="${r1(s * 0.7)}" rx="4" fill="#f3e6cf"/>
     <path d="M${r1(x - s * 0.6)} ${r1(h * 0.86 - s * 0.6)} Q${r1(x)} ${r1(h * 0.86 - s * 1.5)} ${r1(x + s * 0.6)} ${r1(h * 0.86 - s * 0.6)} Z" fill="#e2483f"/>
     <circle cx="${r1(x - s * 0.2)}" cy="${r1(h * 0.86 - s * 0.9)}" r="${r1(s * 0.08)}" fill="#fff"/><circle cx="${r1(x + s * 0.22)}" cy="${r1(h * 0.86 - s * 0.82)}" r="${r1(s * 0.06)}" fill="#fff"/>`;
  const ex = w * (0.25 + rand() * 0.5);
  return `${sky(`${id}c`, "#0d1f2a", mix("#2d5a3f", accent, 0.35), w, h)}
    ${stars(rand, w, h * 0.4, 18)}
    ${trees}
    <ellipse cx="${r1(ex)}" cy="${r1(h * 0.74)}" rx="${r1(w * 0.22)}" ry="${r1(h * 0.1)}" fill="#0b1a14"/>
    <ellipse cx="${r1(ex - 14)}" cy="${r1(h * 0.72)}" rx="7" ry="9" fill="#ffe14d"/><ellipse cx="${r1(ex + 14)}" cy="${r1(h * 0.72)}" rx="7" ry="9" fill="#ffe14d"/>
    <ellipse cx="${r1(ex - 13)}" cy="${r1(h * 0.725)}" rx="2.5" ry="6" fill="#111"/><ellipse cx="${r1(ex + 15)}" cy="${r1(h * 0.725)}" rx="2.5" ry="6" fill="#111"/>
    <path d="M0 ${r1(h * 0.84)} Q${r1(w / 2)} ${r1(h * 0.78)} ${w} ${r1(h * 0.84)} V${h} H0Z" fill="#14281e"/>
    ${mush(w * 0.15, 40)}${mush(w * 0.82, 30)}${mush(w * 0.7, 20)}
    ${flies}`;
};

// ── Neón Cantábrico: ciudad ciberpunk junto al mar, lluvia y letreros ──
const neon: Escena = ({ w, h, rand, id }) => {
  const colors = ["#ff4fa3", "#3dd8ff", "#b57bff", "#4dff9e"];
  let city = "";
  let x = -4;
  while (x < w) {
    const bw = w * (0.08 + rand() * 0.1);
    const bh = h * (0.25 + rand() * 0.35);
    const top = h * 0.68 - bh;
    city += `<rect x="${r1(x)}" y="${r1(top)}" width="${r1(bw)}" height="${r1(bh)}" fill="#120f22"/>`;
    for (let j = 0; j < 6; j++) {
      if (rand() > 0.45) {
        const c = pick(rand, colors);
        city += `<rect x="${r1(x + 4 + rand() * (bw - 10))}" y="${r1(top + 6 + j * (bh / 7))}" width="5" height="3" fill="${c}" opacity=".85"/>`;
      }
    }
    if (rand() > 0.6) {
      const c = pick(rand, colors);
      city += `<rect x="${r1(x + bw * 0.2)}" y="${r1(top + 8)}" width="${r1(bw * 0.6)}" height="10" rx="3" fill="none" stroke="${c}" stroke-width="2.5"/>`;
    }
    x += bw + 3;
  }
  let rain = "";
  for (let i = 0; i < 40; i++) {
    const rx = rand() * w;
    const ry = rand() * h;
    rain += `<path d="M${r1(rx)} ${r1(ry)} l-4 12" stroke="#9fd8ff" stroke-width="1" opacity=".35"/>`;
  }
  return `${sky(`${id}c`, "#06070f", "#2a1240", w, h)}
    <circle cx="${r1(w * 0.75)}" cy="${r1(h * 0.22)}" r="${r1(w * 0.12)}" fill="#ff4fa3" opacity=".25"/>
    ${city}
    <rect y="${r1(h * 0.68)}" width="${w}" height="${r1(h * 0.32)}" fill="#0a1424"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) => `<rect x="${r1(rand() * w)}" y="${r1(h * 0.7 + i * 9)}" width="${r1(10 + rand() * 30)}" height="2" fill="${pick(rand, colors)}" opacity=".55"/>`)
      .join("")}
    ${rain}`;
};

// ── La Cocina del Nigromante: caldero burbujeando, calavera con gorro y croquetas ──
const nigromante: Escena = ({ w, h, rand, accent, id }) => {
  const cx = w / 2;
  const cy = h * 0.68;
  let bubbles = "";
  for (let i = 0; i < 9; i++) {
    bubbles += `<circle cx="${r1(cx + (rand() - 0.5) * w * 0.4)}" cy="${r1(cy - 30 - rand() * h * 0.35)}" r="${r1(3 + rand() * 9)}" fill="none" stroke="#9dff6a" stroke-width="2" opacity="${r1(0.4 + rand() * 0.5)}"/>`;
  }
  const croqueta = (x: number, y: number, a: number) =>
    `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="16" ry="9" fill="#c9852f" transform="rotate(${r1(a)} ${r1(x)} ${r1(y)})"/><ellipse cx="${r1(x - 4)}" cy="${r1(y - 3)}" rx="7" ry="2.5" fill="#e8b468" transform="rotate(${r1(a)} ${r1(x)} ${r1(y)})"/>`;
  return `${sky(`${id}c`, "#140a24", mix("#2c1a46", accent, 0.3), w, h)}
    <circle cx="${r1(cx)}" cy="${r1(cy - 40)}" r="${r1(w * 0.36)}" fill="#7dff4f" opacity=".12"/>
    <path d="M${r1(cx - 20)} ${r1(cy - 60)} q-20 -30 0 -60 q20 -30 0 -60" stroke="#c9ffb0" stroke-width="5" fill="none" opacity=".3"/>
    ${bubbles}
    <g transform="translate(${r1(w * 0.2)} ${r1(h * 0.32)})">
      <path d="M-22 -18 q0 -24 22 -24 q22 0 22 24 v10 h-44z" fill="#fff"/>
      <ellipse cx="0" cy="-30" rx="26" ry="14" fill="#fff"/>
      <path d="M-18 -8 q18 30 36 0 v18 q0 10 -10 10 h-16 q-10 0 -10 -10z" fill="#eae3d2"/>
      <circle cx="-8" cy="4" r="5" fill="#1a1328"/><circle cx="8" cy="4" r="5" fill="#1a1328"/>
      <circle cx="-8" cy="4" r="1.8" fill="#9dff6a"/><circle cx="8" cy="4" r="1.8" fill="#9dff6a"/>
    </g>
    <ellipse cx="${r1(cx)}" cy="${r1(cy - 30)}" rx="${r1(w * 0.3)}" ry="16" fill="#7dff4f"/>
    <path d="M${r1(cx - w * 0.32)} ${r1(cy - 30)} Q${r1(cx - w * 0.34)} ${r1(cy + 50)} ${r1(cx)} ${r1(cy + 56)} Q${r1(cx + w * 0.34)} ${r1(cy + 50)} ${r1(cx + w * 0.32)} ${r1(cy - 30)} Z" fill="#1e1a2a"/>
    <ellipse cx="${r1(cx)}" cy="${r1(cy - 30)}" rx="${r1(w * 0.32)}" ry="10" fill="none" stroke="#2e2840" stroke-width="7"/>
    <path d="M${r1(cx - w * 0.22)} ${r1(cy + 10)} q20 10 40 0" stroke="#3a3350" stroke-width="3" fill="none"/>
    ${croqueta(w * 0.78, h * 0.88, -10)}${croqueta(w * 0.86, h * 0.84, 20)}${croqueta(w * 0.14, h * 0.9, 8)}
    <path d="M0 ${r1(h * 0.93)} H${w} V${h} H0Z" fill="#0c0716"/>`;
};

// Sin universo: una mesa de juego vista desde arriba, con tablero de hexágonos y meeples
const generica: Escena = ({ w, h, rand, accent, neon: n, id }) => {
  const r = Math.max(w, h) / 9;
  const hw = r * Math.sqrt(3);
  let hex = "";
  for (let row = -1; row * r * 1.5 < h + r; row++) {
    for (let col = -1; col * hw < w + hw; col++) {
      const cx = col * hw + (row % 2 ? hw / 2 : 0);
      const cy = row * r * 1.5;
      const pts = [0, 1, 2, 3, 4, 5]
        .map((i) => `${r1(cx + Math.cos(Math.PI / 6 + (i * Math.PI) / 3) * r * 0.94)} ${r1(cy + Math.sin(Math.PI / 6 + (i * Math.PI) / 3) * r * 0.94)}`)
        .join(" L");
      const tono = pick(rand, [mix(accent, "#1a1530", 0.55), mix(n, "#1a1530", 0.7), mix(accent, "#1a1530", 0.75), "#221c38"]);
      hex += `<path d="M${pts}Z" fill="${tono}"/>`;
    }
  }
  const colores = ["#ff4fa3", "#ffd23d", "#4dff9e", "#3dd8ff", "#ff8a3d", "#b57bff"];
  let fichas = "";
  for (let i = 0; i < 4; i++) {
    const x = r1(w * (0.15 + rand() * 0.7));
    const y = r1(h * (0.2 + rand() * 0.65));
    const s = r1(Math.min(w, h) * 0.09);
    const col = pick(rand, colores);
    fichas += `<path transform="translate(${x} ${y}) scale(${r1(s / 20)})" d="M0 -20 a7 7 0 1 1 0.1 0 M-6 -13 Q-20 -12 -20 -4 Q-20 0 -12 0 L-16 18 H-4 L0 8 L4 18 H16 L12 0 Q20 0 20 -4 Q20 -12 6 -13Z" fill="${col}" stroke="#0d0b14" stroke-width="2"/>`;
  }
  return `${sky(`${id}c`, "#1d1736", "#0b0912", w, h)}${hex}
    <circle cx="${r1(w * 0.5)}" cy="${r1(h * 0.45)}" r="${r1(Math.max(w, h) * 0.6)}" fill="${n}" opacity=".12"/>
    ${fichas}`;
};

const ESCENAS: Record<string, Escena> = {
  "los-nueve-faros": faros,
  "mecha-kobo-omori": mecha,
  "cronicas-de-vellum": vellum,
  "bestiario-de-bolsillo": bestiario,
  "neon-cantabrico": neon,
  "la-cocina-del-nigromante": nigromante,
};

export function escenaDe(universeSlug: string | null | undefined): Escena {
  return (universeSlug && ESCENAS[universeSlug]) || generica;
}
