// Ilustraciones de producto hechas con SVG en el servidor, a partir del nombre.
// Cada producto se dibuja con la forma de lo que es (un sobre, una caja, una carta,
// una figura en su peana, una taza…) y lleva "impreso" el arte de su universo.
// No son fotos ni pretenden serlo, y no usan imágenes de nadie.
//
// Misma entrada → mismo dibujo (el nombre hace de semilla).

import { seccion } from "@/lib/secciones";
import { escenaDe, type Escena } from "./escenas";
import { darken, FUENTE, FUENTE_FINA, hash, lighten, mix, r1, rng, splitName, textBlock, wrap, type Rand } from "./kit";

export type ArtInput = {
  name: string;
  topCategorySlug: string;
  categorySlug: string;
  rarity: "common" | "rare" | "epic";
  accent: string | null;
  universeSlug?: string | null;
  view: 1 | 2;
};

const PALETA = ["#7a3fd1", "#d13f7a", "#2f8fb5", "#3fa86b", "#c7782a", "#4a5fd6"];

const W = 400;
const H = 500;

type Ctx = {
  rand: Rand;
  name: string;
  title: string;
  kind: string;
  accent: string;
  neon: string;
  rarity: ArtInput["rarity"];
  escena: Escena;
  defs: string[];
  n: number;
};

function uid(c: Ctx, p: string) {
  return `${p}${c.n++}`;
}

// ── piezas comunes ──

// El arte del universo recortado en un rectángulo (o un círculo)
function arte(c: Ctx, x: number, y: number, w: number, h: number, rx = 0, circle = false) {
  const id = uid(c, "a");
  const shape = circle
    ? `<circle cx="${r1(x + w / 2)}" cy="${r1(y + h / 2)}" r="${r1(Math.min(w, h) / 2)}"/>`
    : `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}"/>`;
  c.defs.push(`<clipPath id="${id}">${shape}</clipPath>`);
  return `<g clip-path="url(#${id})"><g transform="translate(${r1(x)} ${r1(y)})">${c.escena({ w, h, rand: c.rand, accent: c.accent, neon: c.neon, id })}</g></g>`;
}

// Degradado de volumen: claro a un lado, oscuro al otro
function volumen(c: Ctx, color: string, vertical = false) {
  const id = uid(c, "v");
  const [x2, y2] = vertical ? [0, 1] : [1, 0];
  c.defs.push(
    `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${lighten(color, 0.25)}"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="${darken(color, 0.45)}"/></linearGradient>`,
  );
  return `url(#${id})`;
}

function foil(c: Ctx) {
  const id = uid(c, "f");
  const stops =
    c.rarity === "epic"
      ? ["#ff4fa3", "#ffd23d", "#4dff9e", "#3dd8ff", "#b57bff"]
      : [lighten(c.accent, 0.35), c.neon, darken(c.accent, 0.2), lighten(c.neon, 0.3)];
  c.defs.push(
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops.map((s, i) => `<stop offset="${r1(i / (stops.length - 1))}" stop-color="${s}"/>`).join("")}</linearGradient>`,
  );
  return `url(#${id})`;
}

// Caja en perspectiva: frente, tapa y lateral
function caja(x: number, y: number, w: number, h: number, d: number, color: string, frente: string) {
  const dy = r1(d * 0.7);
  return `<path d="M${x} ${y} L${x + d} ${r1(y - dy)} L${x + w + d} ${r1(y - dy)} L${x + w} ${y}Z" fill="${lighten(color, 0.3)}"/>
    <path d="M${x + w} ${y} L${x + w + d} ${r1(y - dy)} L${x + w + d} ${r1(y + h - dy)} L${x + w} ${y + h}Z" fill="${darken(color, 0.4)}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>
    ${frente}
    <path d="M${x} ${y} H${x + w} V${y + h}" stroke="#ffffff" stroke-opacity=".25" stroke-width="1.5" fill="none"/>`;
}

// Banda con el título del producto
function rotulo(c: Ctx, x: number, y: number, w: number, size: number, maxChars: number, fondo = "#0d0b14") {
  const lines = wrap(c.title.toUpperCase(), maxChars, 2);
  const h = lines.length * size * 1.08 + size * 0.7;
  return `<rect x="${x}" y="${y}" width="${w}" height="${r1(h)}" fill="${fondo}" opacity=".88"/>
    ${textBlock(lines, x + w / 2, y + size * 1.05, size, "#ffffff", { stroke: darken(c.neon, 0.5) })}`;
}

function chapa(cx: number, cy: number, r: number, color: string, lineas: string[]) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="#0d0b14" stroke-width="3"/>
    ${textBlock(lineas, cx, cy - (lineas.length - 1) * r * 0.22 + r * 0.14, r1(r * 0.42), "#0d0b14", { lh: r * 0.44 })}`;
}

function sombraSuelo(cx: number, cy: number, rx: number) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${r1(rx * 0.12)}" fill="#000" opacity=".45"/>`;
}

// ── cartas ──

function sobre(c: Ctx) {
  const x = 110;
  const y = 60;
  const w = 180;
  const h = 380;
  let borde = `M${x} ${y + 14}`;
  for (let i = 0; i <= 18; i++) borde += ` L${r1(x + (w / 18) * i)} ${y + (i % 2 ? 0 : 14)}`;
  for (let i = 18; i >= 0; i--) borde += ` L${r1(x + (w / 18) * i)} ${y + h - (i % 2 ? 0 : 14)}`;
  borde += "Z";
  const brillo = [0, 1, 2]
    .map((i) => `<path d="M${x + 20 + i * 60} ${y} l40 0 l-90 ${h} l-40 0z" fill="#fff" opacity=".07"/>`)
    .join("");
  const clip = uid(c, "s");
  c.defs.push(`<clipPath id="${clip}"><path d="${borde}"/></clipPath>`);
  return `${sombraSuelo(200, 450, 110)}
    <g transform="rotate(${r1((c.rand() - 0.5) * 8)} 200 250)">
      <path d="${borde}" fill="${foil(c)}"/>
      <path d="${borde}" fill="${volumen(c, "#000000")}" opacity=".25"/>
      ${textBlock(["SOBRE DE AMPLIACIÓN"], 200, y + 44, 11, "#0d0b14", { family: FUENTE_FINA, weight: 800 })}
      <rect x="${x + 14}" y="${y + 56}" width="${w - 28}" height="210" rx="6" fill="#0d0b14"/>
      ${arte(c, x + 18, y + 60, w - 36, 202, 4)}
      ${rotulo(c, x + 14, y + 272, w - 28, 18, 13)}
      ${textBlock(["10 CARTAS"], 200, y + h - 34, 12, "#0d0b14", { family: FUENTE_FINA, weight: 800 })}
      <g clip-path="url(#${clip})">${brillo}</g>
    </g>`;
}

function cajaSobres(c: Ctx) {
  const color = darken(c.accent, 0.3);
  const cuantos = c.name.match(/(\d+)\s*sobres/i)?.[1] ?? "24";
  const frente = `${arte(c, 60, 150, 260, 172)}
    ${rotulo(c, 60, 322, 260, 19, 18)}
    ${chapa(286, 184, 28, c.neon, [cuantos, "SOBRES"])}`;
  return `${sombraSuelo(215, 410, 160)}${caja(60, 150, 260, 250, 44, color, frente)}`;
}

function dorso(c: Ctx, x: number, y: number, w: number, h: number, a: number) {
  return `<g transform="rotate(${a} ${x + w / 2} ${y + h})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${darken(c.accent, 0.5)}" stroke="#f4f0fb" stroke-width="4"/>
    <rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" rx="6" fill="none" stroke="${c.neon}" stroke-width="2"/>
    <circle cx="${x + w / 2}" cy="${y + h / 2}" r="${r1(w * 0.22)}" fill="none" stroke="${c.neon}" stroke-width="3"/>
    <path d="M${x + w / 2} ${r1(y + h / 2 - w * 0.22)} v${r1(w * 0.44)} M${r1(x + w / 2 - w * 0.22)} ${y + h / 2} h${r1(w * 0.44)}" stroke="${c.neon}" stroke-width="2"/>
  </g>`;
}

function mazo(c: Ctx) {
  const color = darken(c.accent, 0.25);
  const frente = `${arte(c, 120, 170, 160, 160)}${rotulo(c, 120, 330, 160, 15, 13)}
    ${textBlock(["MAZO LISTO PARA JUGAR"], 200, 396, 9, "#ffffff", { family: FUENTE_FINA, weight: 800 })}`;
  return `${sombraSuelo(205, 420, 130)}
    ${dorso(c, 110, 110, 150, 210, -14)}${dorso(c, 150, 100, 150, 210, 10)}
    ${caja(120, 170, 160, 240, 30, color, frente)}`;
}

function carta(c: Ctx) {
  const s = 1;
  const w = 240;
  const h = 336;
  const x = 200 - w / 2;
  const y = 250 - h / 2;
  const marco =
    c.rarity === "epic" ? foil(c) : c.rarity === "rare" ? volumen(c, "#4aa6dd", true) : volumen(c, "#9da3b4", true);
  const coste = 1 + Math.floor(c.rand() * 7);
  const ataque = 1 + Math.floor(c.rand() * 6);
  const defensa = 1 + Math.floor(c.rand() * 6);
  const nombre = wrap(c.title, 20, 1)[0];
  const tipo = (c.kind || "Carta suelta").slice(0, 28);
  return `<g transform="rotate(${r1((c.rand() - 0.5) * 8)} 200 250)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#14111f"/>
    <rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="10" fill="${marco}"/>
    <rect x="${x + 16}" y="${y + 16}" width="${w - 32}" height="26" rx="6" fill="#f4efe3" stroke="#14111f" stroke-width="2"/>
    ${textBlock([nombre], x + 24, y + 34, 12 * s, "#14111f", { anchor: "start" })}
    <circle cx="${x + w - 30}" cy="${y + 29}" r="11" fill="${c.neon}" stroke="#14111f" stroke-width="2"/>
    ${textBlock([String(coste)], x + w - 30, y + 34, 13, "#14111f")}
    <rect x="${x + 16}" y="${y + 48}" width="${w - 32}" height="150" fill="#14111f"/>
    ${arte(c, x + 19, y + 51, w - 38, 144)}
    <rect x="${x + 16}" y="${y + 204}" width="${w - 32}" height="20" rx="5" fill="#f4efe3" stroke="#14111f" stroke-width="2"/>
    ${textBlock([tipo], x + 24, y + 218, 9.5, "#14111f", { anchor: "start", family: FUENTE_FINA, weight: 700 })}
    <rect x="${x + 16}" y="${y + 230}" width="${w - 32}" height="84" rx="5" fill="#efe6d0" stroke="#14111f" stroke-width="2"/>
    ${[0, 1, 2].map((i) => `<rect x="${x + 26}" y="${y + 244 + i * 16}" width="${r1((w - 52) * (i === 2 ? 0.6 : 1))}" height="4" rx="2" fill="#14111f" opacity=".35"/>`).join("")}
    <rect x="${x + w - 62}" y="${y + h - 40}" width="48" height="24" rx="6" fill="#f4efe3" stroke="#14111f" stroke-width="2"/>
    ${textBlock([`${ataque}/${defensa}`], x + w - 38, y + h - 23, 12, "#14111f")}
  </g>`;
}

function cartaSuelta(c: Ctx) {
  return `${sombraSuelo(200, 440, 120)}${carta(c)}`;
}

// ── figuras ──

type Personaje = "farera" | "robot" | "cartografa" | "polilla" | "hacker" | "chef" | "gata" | "mago";

function personajeDe(name: string, universe: string | null | undefined): Personaje {
  const n = name.toLowerCase();
  if (/polilla|bicho|bestia/.test(n)) return "polilla";
  if (/gat[ao]/.test(n)) return "gata";
  if (/robot|ōmori|omori|grúa|mecha|tetera/.test(n)) return "robot";
  if (/farer|faro/.test(n)) return "farera";
  if (/cartógraf|mapa/.test(n)) return "cartografa";
  if (/nigromante|croqueta/.test(n)) return "chef";
  const porUniverso: Record<string, Personaje> = {
    "los-nueve-faros": "farera",
    "mecha-kobo-omori": "robot",
    "cronicas-de-vellum": "cartografa",
    "bestiario-de-bolsillo": "polilla",
    "neon-cantabrico": "hacker",
    "la-cocina-del-nigromante": "chef",
  };
  return (universe && porUniverso[universe]) || "mago";
}

// Personaje de pie con los pies en (0,0), unos 230 de alto
function personaje(c: Ctx, p: Personaje) {
  const ropa = volumen(c, c.accent);
  const piel = volumen(c, "#f1d3b5");
  const cara = (y: number) =>
    `<circle cx="0" cy="${y}" r="30" fill="${piel}"/><circle cx="-10" cy="${y + 2}" r="3.5" fill="#1a1328"/><circle cx="10" cy="${y + 2}" r="3.5" fill="#1a1328"/><path d="M-6 ${y + 13} q6 5 12 0" stroke="#1a1328" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  switch (p) {
    case "farera":
      return `<path d="M-48 0 Q-44 -110 0 -130 Q44 -110 48 0Z" fill="${ropa}"/>
        <path d="M-6 -126 V0" stroke="#000" stroke-opacity=".2" stroke-width="3"/>
        ${cara(-160)}
        <path d="M-40 -170 Q0 -215 40 -170 L54 -160 Q0 -150 -54 -160Z" fill="${volumen(c, "#ffcf3d")}"/>
        <path d="M44 -90 L72 -60" stroke="#2b2b2b" stroke-width="5"/>
        <circle cx="78" cy="-46" r="34" fill="#ffe27a" opacity=".25"/>
        <rect x="66" y="-62" width="24" height="32" rx="5" fill="#ffe27a" stroke="#2b2b2b" stroke-width="4"/>`;
    case "robot":
      return `<rect x="-30" y="-26" width="20" height="26" rx="4" fill="${volumen(c, "#555a6e")}"/><rect x="10" y="-26" width="20" height="26" rx="4" fill="${volumen(c, "#555a6e")}"/>
        <rect x="-56" y="-140" width="112" height="118" rx="14" fill="${ropa}"/>
        <circle cx="0" cy="-90" r="18" fill="#7dfcff" opacity=".9"/><circle cx="0" cy="-90" r="30" fill="#7dfcff" opacity=".2"/>
        <rect x="-90" y="-132" width="30" height="86" rx="12" fill="${volumen(c, "#c9ccd8")}"/><rect x="60" y="-132" width="30" height="86" rx="12" fill="${volumen(c, "#c9ccd8")}"/>
        <rect x="-42" y="-222" width="84" height="74" rx="12" fill="${volumen(c, "#e7e9f2")}"/>
        <rect x="-30" y="-198" width="60" height="18" rx="9" fill="#1a1328"/>
        <circle cx="-14" cy="-189" r="5" fill="#7dfcff"/><circle cx="14" cy="-189" r="5" fill="#7dfcff"/>
        <path d="M0 -222 V-246" stroke="#555a6e" stroke-width="4"/><circle cx="0" cy="-252" r="8" fill="${c.neon}"/>`;
    case "cartografa":
      return `<path d="M-50 0 Q-40 -120 0 -132 Q40 -120 50 0Z" fill="${ropa}"/>
        ${cara(-162)}
        <ellipse cx="0" cy="-186" rx="62" ry="12" fill="${volumen(c, "#5b3a22")}"/>
        <path d="M-30 -190 Q-26 -232 0 -234 Q26 -232 30 -190Z" fill="${volumen(c, "#5b3a22")}"/>
        <path d="M20 -228 q40 -20 50 10" stroke="#c94a3a" stroke-width="4" fill="none"/>
        <g transform="rotate(-12 -35 -78)">
          <rect x="-70" y="-100" width="70" height="44" rx="4" fill="#f2e2b8" stroke="#5b3a22" stroke-width="3"/>
          <path d="M-60 -86 q12 -8 24 0 t24 0" stroke="#a8322a" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
        </g>`;
    case "polilla": {
      const ala = volumen(c, c.accent, true);
      return `<path d="M0 -120 Q-120 -230 -130 -120 Q-120 -60 0 -90Z" fill="${ala}"/>
        <path d="M0 -120 Q120 -230 130 -120 Q120 -60 0 -90Z" fill="${ala}"/>
        <path d="M0 -90 Q-90 -60 -80 -10 Q-40 -20 0 -70Z" fill="${darken(c.accent, 0.2)}"/>
        <path d="M0 -90 Q90 -60 80 -10 Q40 -20 0 -70Z" fill="${darken(c.accent, 0.2)}"/>
        <circle cx="-70" cy="-140" r="18" fill="#ffe14d"/><circle cx="-70" cy="-140" r="8" fill="#1a1328"/>
        <circle cx="70" cy="-140" r="18" fill="#ffe14d"/><circle cx="70" cy="-140" r="8" fill="#1a1328"/>
        <ellipse cx="0" cy="-90" rx="26" ry="70" fill="${volumen(c, "#e9dcc4")}"/>
        <circle cx="0" cy="-170" r="30" fill="${volumen(c, "#f3ead8")}"/>
        <circle cx="-11" cy="-170" r="8" fill="#1a1328"/><circle cx="11" cy="-170" r="8" fill="#1a1328"/>
        <circle cx="-9" cy="-173" r="2.5" fill="#fff"/><circle cx="13" cy="-173" r="2.5" fill="#fff"/>
        <path d="M-10 -198 q-20 -40 -40 -36 M10 -198 q20 -40 40 -36" stroke="#3a2a1c" stroke-width="3" fill="none"/>`;
    }
    case "hacker":
      return `<path d="M-50 0 Q-48 -110 0 -124 Q48 -110 50 0Z" fill="${volumen(c, "#232036")}"/>
        <path d="M-34 -100 L-34 0 M34 -100 L34 0" stroke="${c.neon}" stroke-width="4"/>
        <path d="M-44 -150 Q-44 -218 0 -220 Q44 -218 44 -150 Q44 -120 0 -118 Q-44 -120 -44 -150Z" fill="${volumen(c, "#2d2944")}"/>
        <ellipse cx="0" cy="-152" rx="28" ry="26" fill="${piel}"/>
        <rect x="-32" y="-168" width="64" height="20" rx="10" fill="#3dd8ff" opacity=".35"/>
        <rect x="-30" y="-166" width="60" height="16" rx="8" fill="#3dd8ff"/>
        <path d="M-6 -136 q6 3 12 0" stroke="#1a1328" stroke-width="2.5" fill="none"/>`;
    case "chef":
      return `<path d="M-46 0 Q-44 -110 0 -124 Q44 -110 46 0Z" fill="${volumen(c, "#f4f0fb")}"/>
        <path d="M-30 -90 h60 v80 h-60z" fill="${volumen(c, c.accent)}"/>
        <circle cx="0" cy="-158" r="32" fill="${volumen(c, "#ece4d0")}"/>
        <path d="M-22 -140 q22 18 44 0 v14 q0 8 -8 8 h-28 q-8 0 -8 -8z" fill="#ddd3bc"/>
        <circle cx="-11" cy="-160" r="8" fill="#1a1328"/><circle cx="11" cy="-160" r="8" fill="#1a1328"/>
        <circle cx="-11" cy="-160" r="2.5" fill="#9dff6a"/><circle cx="11" cy="-160" r="2.5" fill="#9dff6a"/>
        <path d="M-30 -186 q-12 -40 14 -40 q6 -20 16 -20 q10 0 16 20 q26 0 14 40z" fill="${volumen(c, "#ffffff")}"/>
        <path d="M46 -80 L74 -150" stroke="#8c6a3a" stroke-width="6" stroke-linecap="round"/><ellipse cx="78" cy="-160" rx="16" ry="10" fill="#b0b4c0"/>`;
    case "gata":
      return `<path d="M30 -10 Q90 -20 80 -100" stroke="${darken(c.accent, 0.2)}" stroke-width="16" fill="none" stroke-linecap="round"/>
        <path d="M-50 0 Q-50 -110 0 -126 Q50 -110 50 0Z" fill="${ropa}"/>
        <path d="M-40 -150 L-38 -226 L-6 -190 L6 -190 L38 -226 L40 -150 Q40 -112 0 -112 Q-40 -112 -40 -150Z" fill="${volumen(c, "#f1e4d0")}"/>
        <path d="M-32 -208 L-30 -190 L-18 -196Z M32 -208 L30 -190 L18 -196Z" fill="#f59ab5"/>
        <ellipse cx="-14" cy="-156" rx="7" ry="9" fill="#3dd8ff"/><ellipse cx="14" cy="-156" rx="7" ry="9" fill="#3dd8ff"/>
        <ellipse cx="-14" cy="-155" rx="2.5" ry="7" fill="#1a1328"/><ellipse cx="14" cy="-155" rx="2.5" ry="7" fill="#1a1328"/>
        <path d="M-5 -138 L0 -133 L5 -138" fill="#f59ab5"/>
        <path d="M-20 -136 H-52 M-20 -130 H-48 M20 -136 H52 M20 -130 H48" stroke="#1a1328" stroke-width="2"/>
        <rect x="-30" y="-60" width="60" height="34" rx="6" fill="#1a1328"/><rect x="-24" y="-54" width="48" height="22" rx="3" fill="${c.neon}" opacity=".85"/>`;
    default:
      return `<path d="M-52 0 Q-40 -120 0 -136 Q40 -120 52 0Z" fill="${ropa}"/>
        ${cara(-166)}
        <path d="M-46 -184 Q0 -172 46 -184 L10 -290 Q0 -300 -8 -288Z" fill="${ropa}"/>
        <path d="M58 -40 L88 -220" stroke="#6b4a2a" stroke-width="6"/><circle cx="90" cy="-228" r="12" fill="${c.neon}"/>`;
  }
}

function peana(c: Ctx, cx: number, y: number, rx: number) {
  const color = darken(c.accent, 0.55);
  const placa = wrap(c.title, 22, 1)[0];
  const ry = r1(rx * 0.22);
  return `<path d="M${cx - rx} ${y} V${y + 26} A${rx} ${ry} 0 0 0 ${cx + rx} ${y + 26} V${y}Z" fill="${volumen(c, color)}"/>
    <ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="${lighten(color, 0.25)}"/>
    <ellipse cx="${cx}" cy="${y}" rx="${rx - 8}" ry="${r1(ry - 4)}" fill="none" stroke="${c.neon}" stroke-width="2" opacity=".7"/>
    <rect x="${cx - 76}" y="${y + 28}" width="152" height="20" rx="4" fill="#d9b45a"/>
    ${textBlock([placa.toUpperCase()], cx, y + 42, 9, "#3a2a10", { family: FUENTE_FINA, weight: 800 })}`;
}

function figuraEscala(c: Ctx, name: string, universe?: string | null) {
  const p = personajeDe(name, universe);
  return `${sombraSuelo(200, 462, 130)}${peana(c, 200, 400, 120)}
    <g transform="translate(200 404) scale(1.05)">${personaje(c, p)}</g>`;
}

function figuraChibi(c: Ctx, name: string, universe?: string | null) {
  const p = personajeDe(name, universe);
  const color = darken(c.accent, 0.2);
  const frente = `${arte(c, 80, 112, 220, 300)}
    <rect x="80" y="112" width="220" height="300" fill="#000" opacity=".35"/>
    <rect x="104" y="160" width="172" height="226" rx="20" fill="#0d0b14" opacity=".55"/>
    <g transform="translate(190 376) scale(.7)">${personaje(c, p)}</g>
    <rect x="104" y="160" width="172" height="226" rx="20" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="3"/>
    <path d="M114 170 l40 0 l-30 120 l-10 0z" fill="#fff" opacity=".12"/>
    ${rotulo(c, 80, 112, 220, 15, 18)}`;
  return `${sombraSuelo(205, 430, 140)}${caja(80, 112, 220, 300, 36, color, frente)}`;
}

function maqueta(c: Ctx, name: string, universe?: string | null) {
  const p = personajeDe(name, universe);
  const color = darken(c.accent, 0.35);
  const frente = `${arte(c, 40, 200, 300, 170)}
    <g transform="translate(262 366) scale(.6)">${personaje(c, p)}</g>
    <rect x="40" y="200" width="300" height="30" fill="${c.neon}"/>
    ${textBlock(["KIT DE MONTAJE · 1/144"], 190, 221, 14, "#0d0b14")}
    ${textBlock(wrap(c.title.toUpperCase(), 14, 2), 56, 268, 18, "#ffffff", { anchor: "start", stroke: "#0d0b14" })}`;
  return `${sombraSuelo(210, 395, 180)}${caja(40, 200, 300, 170, 40, color, frente)}`;
}

// ── merchandising ──

function camiseta(c: Ctx, sudadera: boolean) {
  const tela = volumen(c, sudadera ? darken(c.accent, 0.45) : "#1c1a28");
  const cuello = sudadera
    ? `<path d="M150 112 Q200 60 250 112 Q240 150 200 150 Q160 150 150 112Z" fill="${darken(c.accent, 0.6)}"/>`
    : `<path d="M168 104 Q200 134 232 104" stroke="#2c2940" stroke-width="10" fill="none"/>`;
  const manga = sudadera ? 380 : 210;
  return `${sombraSuelo(200, 455, 130)}
    <path d="M150 100 L80 130 L50 ${manga} L100 ${manga + 10} L118 170 L118 430 L282 430 L282 170 L300 ${manga + 10} L350 ${manga} L320 130 L250 100 Q200 130 150 100Z" fill="${tela}" stroke="#0d0b14" stroke-width="3" stroke-linejoin="round"/>
    ${cuello}
    ${sudadera ? `<path d="M150 370 H250 V410 H150Z" fill="#000" opacity=".2"/><path d="M190 150 V178 M210 150 V178" stroke="#ddd" stroke-width="2"/>` : ""}
    ${arte(c, 140, 180, 120, 120, 0, true)}
    <circle cx="200" cy="240" r="60" fill="none" stroke="${c.neon}" stroke-width="3"/>
    ${textBlock(wrap(c.title.toUpperCase(), 16, 2), 200, 326, 13, "#ffffff")}`;
}

function taza(c: Ctx) {
  return `${sombraSuelo(200, 392, 120)}
    <path d="M276 200 q70 0 70 70 q0 70 -70 70" stroke="${volumen(c, "#e9e4f2")}" stroke-width="24" fill="none"/>
    <rect x="110" y="170" width="170" height="210" rx="16" fill="${volumen(c, "#f4f0fb")}"/>
    ${arte(c, 110, 205, 170, 135)}
    <rect x="110" y="205" width="170" height="135" fill="${volumen(c, "#000000")}" opacity=".25"/>
    ${textBlock(wrap(c.title.toUpperCase(), 14, 2), 195, 360, 12, "#1a1328")}
    <ellipse cx="195" cy="170" rx="85" ry="16" fill="#d8d2e4"/><ellipse cx="195" cy="172" rx="74" ry="11" fill="#3a2414"/>
    <path d="M165 150 q-14 -24 0 -48 q14 -24 0 -48 M205 146 q-14 -24 0 -48 q14 -24 0 -48" stroke="#ffffff" stroke-width="5" fill="none" opacity=".3" stroke-linecap="round"/>`;
}

function termo(c: Ctx) {
  return `${sombraSuelo(200, 452, 90)}
    <rect x="150" y="80" width="100" height="40" rx="10" fill="${volumen(c, "#555a6e")}"/>
    <rect x="140" y="116" width="120" height="330" rx="22" fill="${volumen(c, darken(c.accent, 0.3))}"/>
    ${arte(c, 140, 170, 120, 200)}
    <rect x="140" y="170" width="120" height="200" fill="${volumen(c, "#000000")}" opacity=".3"/>
    ${textBlock(wrap(c.title.toUpperCase(), 10, 3), 200, 398, 12, "#ffffff")}`;
}

function delantal(c: Ctx) {
  return `${sombraSuelo(200, 460, 120)}
    <path d="M160 60 Q200 40 240 60" stroke="#3a3350" stroke-width="6" fill="none"/>
    <path d="M150 70 H250 L262 170 Q330 170 320 190 L300 440 H100 L80 190 Q70 170 138 170Z" fill="${volumen(c, mix(c.accent, "#1c1a28", 0.4))}" stroke="#0d0b14" stroke-width="3"/>
    <path d="M80 190 L20 200 M320 190 L380 200" stroke="#3a3350" stroke-width="6"/>
    ${arte(c, 140, 186, 120, 120, 0, true)}
    <rect x="140" y="350" width="120" height="66" rx="8" fill="#000" opacity=".25"/>
    ${textBlock(wrap(c.title.toUpperCase(), 14, 2), 200, 330, 12, "#ffffff")}`;
}

function bolsa(c: Ctx) {
  return `${sombraSuelo(200, 452, 130)}
    <path d="M150 170 Q150 70 200 70 Q250 70 250 170" stroke="#d8ccb0" stroke-width="12" fill="none"/>
    <path d="M100 160 H300 L310 440 H90Z" fill="${volumen(c, "#e9dcc0")}" stroke="#a8956d" stroke-width="2"/>
    ${arte(c, 130, 200, 140, 150, 10)}
    ${textBlock(wrap(c.title.toUpperCase(), 14, 2), 200, 385, 13, "#2b2116")}`;
}

function poster(c: Ctx) {
  return `${sombraSuelo(200, 470, 130)}
    <path d="M200 30 L120 66 M200 30 L280 66" stroke="#aaa" stroke-width="2"/><circle cx="200" cy="30" r="5" fill="#ccc"/>
    <rect x="78" y="62" width="244" height="372" fill="${volumen(c, "#2a2338")}"/>
    <rect x="90" y="74" width="220" height="348" fill="#f4f0e6"/>
    ${arte(c, 104, 88, 192, 260)}
    ${textBlock(wrap(c.title.toUpperCase(), 18, 2), 200, 376, 14, "#1a1328")}
    <path d="M90 74 l60 0 l-60 120z" fill="#fff" opacity=".1"/>`;
}

// ── videojuegos ──

function coleccionista(c: Ctx) {
  const color = darken(c.accent, 0.45);
  const frente = `${arte(c, 50, 120, 260, 250)}
    <rect x="50" y="226" width="260" height="34" fill="${foil(c)}"/>
    ${textBlock(["EDICIÓN COLECCIONISTA"], 180, 249, 15, "#0d0b14")}
    ${rotulo(c, 50, 120, 260, 20, 18)}`;
  const juego = `<g transform="rotate(-6 120 380)">
      <rect x="70" y="270" width="120" height="160" rx="6" fill="#1c1a28"/>
      <rect x="70" y="270" width="120" height="22" rx="6" fill="${c.neon}"/>
      ${arte(c, 76, 296, 108, 128)}
    </g>`;
  return `${sombraSuelo(220, 440, 170)}${caja(50, 120, 260, 250, 46, color, frente)}${juego}`;
}

function vinilo(c: Ctx) {
  const surcos = [100, 88, 76, 64, 52]
    .map((r) => `<circle cx="270" cy="230" r="${r}" fill="none" stroke="#2b2b2b" stroke-width="1.5"/>`)
    .join("");
  return `${sombraSuelo(210, 440, 160)}
    <circle cx="270" cy="230" r="118" fill="#0b0b0b"/>${surcos}
    <path d="M200 140 A118 118 0 0 1 340 160" stroke="#fff" stroke-opacity=".12" stroke-width="10" fill="none"/>
    <circle cx="270" cy="230" r="36" fill="${c.neon}"/><circle cx="270" cy="230" r="5" fill="#0b0b0b"/>
    <rect x="50" y="100" width="250" height="250" fill="#0d0b14"/>
    ${arte(c, 54, 104, 242, 242)}
    <rect x="54" y="280" width="242" height="66" fill="#0d0b14" opacity=".75"/>
    ${textBlock(wrap(c.title.toUpperCase(), 22, 2), 175, 306, 14, "#ffffff")}
    <path d="M54 104 l90 0 l-90 150z" fill="#fff" opacity=".07"/>`;
}

function casete(c: Ctx) {
  return `${sombraSuelo(200, 400, 160)}
    <g transform="rotate(-4 200 260)">
      <rect x="50" y="150" width="300" height="200" rx="14" fill="${volumen(c, "#2a2638")}"/>
      ${arte(c, 66, 166, 268, 110, 6)}
      <rect x="66" y="232" width="268" height="44" fill="#f4efe3"/>
      ${textBlock(wrap(c.title.toUpperCase(), 26, 1), 200, 252, 12, "#1a1328")}
      <rect x="130" y="258" width="140" height="14" rx="7" fill="#1a1328"/>
      <circle cx="150" cy="265" r="9" fill="#f4efe3"/><circle cx="250" cy="265" r="9" fill="#f4efe3"/>
      <path d="M110 350 L130 300 H270 L290 350Z" fill="#1a1726"/>
    </g>`;
}

// ── juegos de mesa ──

function juegoMesa(c: Ctx) {
  const color = darken(c.accent, 0.3);
  const min = 2 + Math.floor(c.rand() * 2);
  const max = min + 2 + Math.floor(c.rand() * 3);
  const mins = [30, 45, 60, 90][Math.floor(c.rand() * 4)];
  const frente = `${arte(c, 40, 140, 300, 250)}
    ${rotulo(c, 40, 140, 300, 24, 16)}
    <rect x="52" y="352" width="140" height="28" rx="14" fill="#0d0b14" opacity=".85"/>
    ${textBlock([`${min}-${max} · ${mins} MIN`], 122, 371, 12, c.neon)}`;
  return `${sombraSuelo(210, 418, 180)}${caja(40, 140, 300, 250, 44, color, frente)}`;
}

// ── accesorios ──

function dados(c: Ctx) {
  const a = c.accent;
  const b = c.neon;
  const d20 = (cx: number, cy: number, r: number, col: string) => {
    const pts = [0, 1, 2, 3, 4, 5].map((i) => [
      cx + Math.cos(-Math.PI / 2 + (i * Math.PI) / 3) * r,
      cy + Math.sin(-Math.PI / 2 + (i * Math.PI) / 3) * r,
    ]);
    const P = (i: number) => `${r1(pts[i][0])} ${r1(pts[i][1])}`;
    const t = [cx, cy - r * 0.45, cx - r * 0.5, cy + r * 0.38, cx + r * 0.5, cy + r * 0.38].map(r1);
    const T = (i: number) => `${t[i * 2]} ${t[i * 2 + 1]}`;
    return `<path d="M${P(0)} L${P(1)} L${P(2)} L${P(3)} L${P(4)} L${P(5)}Z" fill="${darken(col, 0.35)}"/>
      <path d="M${P(0)} L${P(1)} L${T(0)}Z M${P(0)} L${T(0)} L${P(5)}Z" fill="${lighten(col, 0.25)}"/>
      <path d="M${P(1)} L${P(2)} L${T(2)} L${T(0)}Z" fill="${col}"/>
      <path d="M${P(5)} L${P(4)} L${T(1)} L${T(0)}Z" fill="${darken(col, 0.15)}"/>
      <path d="M${T(1)} L${P(4)} L${P(3)} Z M${T(2)} L${P(3)} L${P(2)}Z" fill="${darken(col, 0.3)}"/>
      <path d="M${T(0)} L${T(1)} L${T(2)}Z" fill="${lighten(col, 0.1)}"/>
      <path d="M${P(0)} L${P(1)} L${P(2)} L${P(3)} L${P(4)} L${P(5)}Z M${T(0)} L${T(1)} L${T(2)}Z M${P(0)} L${T(0)} M${P(1)} L${T(0)} M${P(5)} L${T(0)} M${P(2)} L${T(2)} M${P(3)} L${T(2)} M${P(3)} L${T(1)} M${P(4)} L${T(1)}" fill="none" stroke="#0d0b14" stroke-width="2.5" stroke-linejoin="round"/>
      ${textBlock(["20"], cx, cy + r * 0.2, r1(r * 0.3), "#ffffff", { stroke: "#0d0b14" })}`;
  };
  const d6 = (x: number, y: number, s: number, col: string) => {
    const pip = (px: number, py: number) => `<circle cx="${r1(px)}" cy="${r1(py)}" r="${r1(s * 0.08)}" fill="#ffffff"/>`;
    return `<path d="M${x} ${y} l${s * 0.5} ${-s * 0.3} l${s} 0 l${-s * 0.5} ${s * 0.3}Z" fill="${lighten(col, 0.2)}"/>
      <path d="M${x + s} ${y} l${s * 0.5} ${-s * 0.3} v${s} l${-s * 0.5} ${s * 0.3}Z" fill="${darken(col, 0.35)}"/>
      <rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${col}"/>
      ${pip(x + s * 0.25, y + s * 0.25)}${pip(x + s * 0.5, y + s * 0.5)}${pip(x + s * 0.75, y + s * 0.75)}
      <path d="M${x} ${y} h${s} v${s} h${-s}Z M${x} ${y} l${s * 0.5} ${-s * 0.3} h${s} l${-s * 0.5} ${s * 0.3} M${x + s * 1.5} ${y - s * 0.3} v${s} l${-s * 0.5} ${s * 0.3}" fill="none" stroke="#0d0b14" stroke-width="2.5" stroke-linejoin="round"/>`;
  };
  const d4 = (cx: number, cy: number, s: number, col: string) =>
    `<path d="M${cx} ${cy - s} L${cx - s} ${cy + s * 0.6} L${cx} ${cy + s * 0.3}Z" fill="${col}"/>
     <path d="M${cx} ${cy - s} L${cx + s} ${cy + s * 0.6} L${cx} ${cy + s * 0.3}Z" fill="${darken(col, 0.3)}"/>
     <path d="M${cx - s} ${cy + s * 0.6} L${cx} ${cy + s * 0.3} L${cx + s} ${cy + s * 0.6}Z" fill="${darken(col, 0.5)}"/>
     <path d="M${cx} ${cy - s} L${cx - s} ${cy + s * 0.6} L${cx + s} ${cy + s * 0.6}Z M${cx} ${cy - s} L${cx} ${cy + s * 0.3}" fill="none" stroke="#0d0b14" stroke-width="2.5" stroke-linejoin="round"/>`;
  return `${sombraSuelo(200, 420, 160)}
    ${d6(70, 320, 80, mix(a, b, 0.5))}
    ${d4(310, 350, 50, lighten(b, 0.1))}
    ${d20(200, 220, 112, a)}
    ${textBlock(wrap(c.title.toUpperCase(), 22, 2), 200, 466, 15, "#ffffff", { stroke: "#0d0b14" })}`;
}

function fundas(c: Ctx) {
  const color = darken(c.accent, 0.3);
  const uds = c.name.match(/\((\d+)/)?.[1] ?? "100";
  const frente = `${arte(c, 210, 250, 140, 150)}${rotulo(c, 210, 250, 140, 13, 14)}
    ${chapa(320, 374, 20, c.neon, [uds])}`;
  let mangas = "";
  for (let i = 0; i < 4; i++) {
    mangas += `<g transform="rotate(${-24 + i * 10} 170 420)">
      <rect x="90" y="120" width="140" height="200" rx="8" fill="${darken(c.accent, 0.5)}"/>
      <rect x="90" y="120" width="140" height="200" rx="8" fill="${foil(c)}" opacity=".35"/>
      <rect x="90" y="120" width="140" height="200" rx="8" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="2"/>
      <path d="M98 128 l40 0 l-40 90z" fill="#fff" opacity=".18"/>
    </g>`;
  }
  return `${sombraSuelo(230, 440, 150)}${mangas}${caja(210, 250, 140, 150, 26, color, frente)}`;
}

function tapete(c: Ctx) {
  return `${sombraSuelo(200, 430, 190)}
    <g transform="translate(60 210) skewX(-14) scale(1 .62)">
      <rect x="40" y="0" width="300" height="340" rx="18" fill="#0d0b14"/>
      ${arte(c, 46, 6, 288, 328, 14)}
      <rect x="66" y="40" width="70" height="98" rx="6" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="8 6"/>
      <rect x="160" y="40" width="70" height="98" rx="6" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="8 6"/>
    </g>
    ${textBlock(wrap(c.title.toUpperCase(), 20, 2), 200, 120, 22, "#ffffff", { stroke: "#0d0b14" })}
    ${textBlock(["TAPETE DE JUEGO · 60 × 35"], 200, 176, 11, c.neon, { family: FUENTE_FINA, weight: 800 })}`;
}

function carpeta(c: Ctx) {
  const anillas = [0, 1, 2]
    .map((i) => `<rect x="96" y="${150 + i * 90}" width="26" height="12" rx="6" fill="${volumen(c, "#c9ccd8", true)}"/>`)
    .join("");
  return `${sombraSuelo(210, 455, 150)}
    <rect x="90" y="70" width="250" height="370" rx="14" fill="${volumen(c, darken(c.accent, 0.4))}"/>
    <rect x="90" y="70" width="36" height="370" rx="10" fill="${darken(c.accent, 0.6)}"/>
    ${anillas}
    ${arte(c, 146, 96, 172, 230, 8)}
    ${rotulo(c, 140, 340, 184, 17, 15)}`;
}

function cajaMazo(c: Ctx) {
  const esMadera = /madera/i.test(c.name);
  const color = esMadera ? "#8a5a2e" : darken(c.accent, 0.3);
  const vetas = esMadera
    ? [0, 1, 2, 3, 4].map((i) => `<path d="M100 ${200 + i * 40} q90 -14 200 6" stroke="#5c3a1a" stroke-width="2" fill="none" opacity=".6"/>`).join("")
    : "";
  const frente = `${vetas}${arte(c, 140, 210, 120, 120, 0, true)}
    <circle cx="200" cy="270" r="62" fill="none" stroke="#d9b45a" stroke-width="5"/>
    ${rotulo(c, 100, 350, 200, 15, 18)}`;
  return `${sombraSuelo(215, 420, 150)}${caja(100, 190, 200, 220, 60, color, frente)}`;
}

// ── fondo ──

function fondo(rand: Rand, neon: string, rarity: ArtInput["rarity"]) {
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
  const count = rarity === "common" ? 3 : rarity === "rare" ? 8 : 14;
  for (let i = 0; i < count; i++) {
    const x = r1(30 + rand() * (W - 60));
    const y = r1(30 + rand() * (H - 60));
    const k = r1(3 + rand() * 6);
    sparkles.push(`<path d="M${x} ${r1(y - k)} Q${x} ${y} ${r1(x + k)} ${y} Q${x} ${y} ${x} ${r1(y + k)} Q${x} ${y} ${r1(x - k)} ${y} Q${x} ${y} ${x} ${r1(y - k)}Z"/>`);
  }
  return `<defs>
    <radialGradient id="brillo" cx=".5" cy=".46" r=".62">
      <stop offset="0" stop-color="${neon}" stop-opacity=".5"/>
      <stop offset=".55" stop-color="${neon}" stop-opacity=".1"/>
      <stop offset="1" stop-color="${neon}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="noche" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1d1736"/>
      <stop offset="1" stop-color="#0b0912"/>
    </linearGradient>
    <pattern id="trama" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="1.6" fill="${neon}" opacity=".3"/>
    </pattern>
    <linearGradient id="fundido" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="abajo"><rect width="${W}" height="${H}" fill="url(#fundido)"/></mask>
    <filter id="halo" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="14" result="difuso"/>
      <feFlood flood-color="${neon}" flood-opacity=".5"/>
      <feComposite in2="difuso" operator="in" result="luz"/>
      <feMerge><feMergeNode in="luz"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#noche)"/>
  <g fill="${neon}" opacity=".07">${rays.join("")}</g>
  <rect width="${W}" height="${H}" fill="url(#brillo)"/>
  <rect width="${W}" height="${H}" fill="url(#trama)" mask="url(#abajo)"/>
  <g fill="#ffffff" opacity=".8">${sparkles.join("")}</g>`;
}

function objeto(c: Ctx, input: ArtInput): string {
  const n = input.name.toLowerCase();
  switch (input.categorySlug) {
    case "sobres":
      return sobre(c);
    case "cajas-de-sobres":
      return cajaSobres(c);
    case "mazos-preconstruidos":
      return mazo(c);
    case "cartas-sueltas":
      return cartaSuelta(c);
    case "figuras-escala":
      return figuraEscala(c, input.name, input.universeSlug);
    case "figuras-chibi":
      return figuraChibi(c, input.name, input.universeSlug);
    case "maquetas":
      return maqueta(c, input.name, input.universeSlug);
    case "ropa":
      return camiseta(c, /sudadera/.test(n));
    case "hogar":
      if (/termo/.test(n)) return termo(c);
      if (/delantal/.test(n)) return delantal(c);
      if (/bolsa/.test(n)) return bolsa(c);
      return taza(c);
    case "posters-y-laminas":
      return poster(c);
    case "ediciones-coleccionista":
      return coleccionista(c);
    case "bandas-sonoras":
      return /casete|cinta/.test(n) ? casete(c) : vinilo(c);
    case "dados":
      return dados(c);
    case "fundas":
      return fundas(c);
    case "tapetes":
      return tapete(c);
    case "cajas-y-carpetas":
      return /carpeta/.test(n) ? carpeta(c) : cajaMazo(c);
    default:
      if (input.topCategorySlug === "cartas") return cartaSuelta(c);
      if (input.topCategorySlug === "figuras") return figuraEscala(c, input.name, input.universeSlug);
      if (input.topCategorySlug === "merch-anime") return taza(c);
      return juegoMesa(c);
  }
}

export function renderIllustration(input: ArtInput): string {
  const rand = rng(hash(`${input.name}#${input.view}`));
  const neon = seccion(input.topCategorySlug).neon;
  const { title, kind } = splitName(input.name);
  const c: Ctx = {
    rand,
    name: input.name,
    title,
    kind,
    // sin universo, un color propio por producto para que no salgan todos iguales
    accent: input.accent ?? PALETA[hash(input.name) % PALETA.length],
    neon,
    rarity: input.rarity,
    escena: escenaDe(input.universeSlug),
    defs: [],
    n: 0,
  };

  // vista 1: el producto; vista 2: su ilustración a sangre, como una lámina
  const cuerpo =
    input.view === 2
      ? `${arte(c, 0, 0, W, H)}
         <rect y="${H - 110}" width="${W}" height="110" fill="#0d0b14" opacity=".8"/>
         ${textBlock(wrap(title.toUpperCase(), 20, 2), W / 2, H - 66, 22, "#ffffff", { stroke: darken(neon, 0.5) })}
         ${textBlock(["ILUSTRACIÓN ORIGINAL"], W / 2, H - 18, 10, neon, { family: FUENTE_FINA, weight: 800 })}`
      : `${fondo(rand, neon, input.rarity)}<g filter="url(#halo)">${objeto(c, input)}</g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FUENTE}">
  <defs>${c.defs.join("")}</defs>
  ${cuerpo}
</svg>`;
}
