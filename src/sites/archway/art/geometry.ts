/** The drink is a tapered cylinder seen from slightly above. Every edge is an arc of an ellipse. */
export const W = 480;
export const CX = W / 2;
export const TILT = 0.135;

/** Half the liquid's width at height y (0 = the top of the liquid). */
export const half = (y: number) => 184 - y * 0.12;

export interface Slab {
  id: string;
  y0: number;
  y1: number;
}

const HEIGHTS: [string, number][] = [
  ["frappe", 90],
  ["coffee", 82],
  ["tea", 82],
  ["smoothie", 74],
  ["syrup", 82],
];

const SLABS = HEIGHTS.reduce<Slab[]>((all, [id, h]) => {
  const y0 = all.at(-1)?.y1 ?? 0;
  return [...all, { id, y0, y1: y0 + h }];
}, []);

export function slab(id: string): Slab {
  const found = SLABS.find((s) => s.id === id);
  if (!found) throw new Error(`No layer ${id}`);
  return found;
}

const r = (n: number) => Math.round(n * 10) / 10;

/** A point on the front of the cup: f runs from -1 (left edge) to 1 (right edge). */
export function front(f: number, y: number, extra = 0): [number, number] {
  const w = half(y) + extra;
  return [CX + w * f, y + w * TILT * Math.sqrt(Math.max(0, 1 - f * f))];
}

const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

/** Outline of a slab's curved front between two heights. */
export function face(y0: number, y1: number, extra = 0): string {
  const a = half(y0) + extra;
  const b = half(y1) + extra;
  return `M${r(CX - a)} ${r(y0)}A${r(a)} ${r(a * TILT)} 0 0 0 ${r(CX + a)} ${r(y0)}L${r(CX + b)} ${r(y1)}A${r(b)} ${r(b * TILT)} 0 0 1 ${r(CX - b)} ${r(y1)}Z`;
}

/** A vertical strip of the front, for stepped shading. */
export function strip(f0: number, f1: number, y0: number, y1: number, extra = 0): string {
  const top = steps(f0, f1, 8).map((f) => front(f, y0, extra));
  const low = steps(f1, f0, 8).map((f) => front(f, y1, extra));
  return `M${[...top, ...low].map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`;
}

/** The layer above sinking into this one: a wavy band hanging from the top edge. */
export function bleed(y0: number, depth: number, seed: number): string {
  const top = steps(-1, 1, 24).map((f) => front(f, y0));
  const pts = steps(1, -1, 28).map((f) => {
    const n = Math.sin(f * 7 + seed) * 0.5 + Math.sin(f * 13.7 + seed * 2.3) * 0.3 + Math.sin(f * 3.1 + seed * 0.7) * 0.35;
    const [x, y] = front(f, y0);
    return [x, y + depth * (0.55 + n * 0.55)] as [number, number];
  });
  let d = `M${top.map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}`;
  pts.forEach(([x, y], i) => {
    if (i === 0) d += `L${r(x)} ${r(y)}`;
    const next = pts[i + 1];
    if (next) d += `Q${r(x)} ${r(y)} ${r((x + next[0]) / 2)} ${r((y + next[1]) / 2)}`;
  });
  return `${d}Z`;
}

/** A baseline that follows the glass, for lettering. */
export function baseline(y: number, from: number, to: number, extra = 0): string {
  const [x0, a] = front(from, y, extra);
  const [x1, b] = front(to, y, extra);
  const w = half(y) + extra;
  return `M${r(x0)} ${r(a)}A${r(w)} ${r(w * TILT)} 0 0 0 ${r(x1)} ${r(b)}`;
}
