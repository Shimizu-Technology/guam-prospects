/** The two inks everything is printed in, and their tints. */
export const INK = "#0a2342";
export const BLUE = "#07549d";
export const MID = "#7fa8cb";
export const ICE = "#d7e8f4";
export const WHITE = "#ffffff";
export const RED = "#c72035";
export const DEEP = "#861124";
export const BLUSH = "#f4cfcb";

const n = (v: number) => Math.round(v * 10) / 10;

/** Repeatable "random", so the drawing is the same on every visit. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** An engraver's line: thin at both ends, swelling to `w` in the middle. Filled, not stroked. */
export function swell(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ox = (-dy / len) * w;
  const oy = (dx / len) * w;
  return `M${n(x0)} ${n(y0)}Q${n(cx + ox)} ${n(cy + oy)} ${n(x1)} ${n(y1)}Q${n(cx - ox)} ${n(cy - oy)} ${n(x0)} ${n(y0)}Z`;
}

/** `count` paths, with t running from 0 to 1. */
export function many(count: number, draw: (t: number, i: number) => string): string {
  return Array.from({ length: count }, (_, i) => draw(count === 1 ? 0 : i / (count - 1), i)).join("");
}

/** Upright shading on a round thing: lines crowd together as the side turns away. */
export function turn(cx: number, r: number, top: number, bottom: number, bow: number, from: number, to: number, count: number, w = 1.1): string {
  return many(count, (t) => {
    const a = from + (to - from) * t;
    const x = cx + r * Math.sin(a);
    const drop = bow * Math.cos(a);
    return swell(x, top + drop, x, (top + bottom) / 2 + drop, x, bottom + drop, w * (0.5 + t * 0.7));
  });
}

/** Short flecks scattered through an ellipse: marbling, flakes, frost, crumbs. */
export function flecks(seed: number, count: number, cx: number, cy: number, rx: number, ry: number, size: number, w: number, lean = 0): string {
  const roll = dice(seed);
  return many(count, () => {
    const a = roll() * Math.PI * 2;
    const d = Math.sqrt(roll());
    const x = cx + Math.cos(a) * d * rx;
    const y = cy + Math.sin(a) * d * ry;
    const dir = lean + (roll() - 0.5) * 1.6;
    const l = size * (0.5 + roll());
    return swell(x, y, x + (Math.cos(dir) * l) / 2 + (roll() - 0.5) * 4, y + (Math.sin(dir) * l) / 2, x + Math.cos(dir) * l, y + Math.sin(dir) * l, w);
  });
}
