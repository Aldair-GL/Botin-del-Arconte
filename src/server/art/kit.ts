// Utilidades pequeñas para dibujar SVG a mano: azar con semilla, colores y texto.

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// xorshift: misma semilla, misma secuencia
export function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10_000) / 10_000;
  };
}

export type Rand = () => number;

export const r1 = (n: number) => Math.round(n * 10) / 10;

export function pick<T>(rand: Rand, list: readonly T[]): T {
  return list[Math.floor(rand() * list.length) % list.length];
}

// ── color ──

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex([r, g, b]: [number, number, number]) {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}

export function mix(a: string, b: string, t: number): string {
  const ca = parse(a);
  const cb = parse(b);
  return toHex([0, 1, 2].map((i) => ca[i] + (cb[i] - ca[i]) * t) as [number, number, number]);
}

export const lighten = (c: string, t: number) => mix(c, "#ffffff", t);
export const darken = (c: string, t: number) => mix(c, "#000000", t);

// ── texto ──

// Los nombres vienen de la base de datos: dentro de un SVG hay que escaparlos.
export function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Corta en líneas de como mucho `max` caracteres sin partir palabras.
export function wrap(text: string, max: number, maxLines = 3): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (!line) line = word;
    else if ((line + " " + word).length <= max) line += " " + word;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    return kept;
  }
  return lines;
}

// "Caja de 24 sobres «Mareas de Tinta»" → título "Mareas de Tinta", resto "Caja de 24 sobres"
export function splitName(name: string): { title: string; kind: string } {
  const m = /«([^»]+)»/.exec(name);
  if (!m) return { title: name, kind: "" };
  const kind = name.replace(m[0], "").replace(/\s+/g, " ").trim();
  return { title: m[1], kind };
}

export const FUENTE = "'Arial Black','Segoe UI Black',Impact,sans-serif";
export const FUENTE_FINA = "'Segoe UI','Helvetica Neue',Arial,sans-serif";

// Bloque de texto centrado en (cx, y) con varias líneas
export function textBlock(
  lines: string[],
  cx: number,
  y: number,
  size: number,
  fill: string,
  opts: { weight?: number; family?: string; lh?: number; stroke?: string; anchor?: "middle" | "start" } = {},
): string {
  const lh = opts.lh ?? size * 1.08;
  const family = opts.family ?? FUENTE;
  const stroke = opts.stroke ? ` stroke="${opts.stroke}" stroke-width="${r1(size / 6)}" paint-order="stroke" stroke-linejoin="round"` : "";
  return lines
    .map(
      (l, i) =>
        `<text x="${r1(cx)}" y="${r1(y + i * lh)}" font-family="${family}" font-size="${size}" font-weight="${opts.weight ?? 900}" fill="${fill}" text-anchor="${opts.anchor ?? "middle"}"${stroke}>${esc(l)}</text>`,
    )
    .join("");
}
