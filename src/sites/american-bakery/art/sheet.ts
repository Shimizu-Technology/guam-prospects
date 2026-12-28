/** Focaccia the two ways it's sold: a whole sheet in its pan, and the round, brown and flecked, beside it on the counter. */
import { dot, EYE, mix, poly, project, rnd, shadow, type Ctx, type P3, type Pt, type View } from "./solid";

/** Half the sheet's length and depth, and how high it stands. */
const LONG = 1.62, DEEP = 1.1, H = 0.27;
/** The round: where it lies, how wide it is from the middle and how high its edge stands. */
const ROUND = { s: 2.72, w: -0.12, r: 0.8, h: 0.2 };

/** The sheet follows the pan: straight sides, a little uneven, with round corners. */
const sheetEdge = (grow: number): Pt[] => {
  const a = LONG + grow, b = DEEP + grow, r = 0.2, pts: Pt[] = [];
  const corners: [number, number, number][] = [[a - r, -b + r, -0.5], [a - r, b - r, 0], [-a + r, b - r, 0.5], [-a + r, -b + r, 1]];
  corners.forEach(([x, z, from], n) => {
    for (let i = 0; i <= 6; i++) pts.push([x + Math.cos((from + i / 12) * Math.PI) * r, z + Math.sin((from + i / 12) * Math.PI) * r]);
    const [nx, nz] = corners[(n + 1) % 4]!, [lx, lz] = pts[pts.length - 1]!;
    for (let i = 1; i < 12; i++) {
      const out = (rnd(n * 40 + i) - 0.5) * 0.022;
      pts.push(n % 2 ? [lx + ((nx - x) * i) / 12, lz + out] : [lx + out, lz + ((nz - z) * i) / 12]);
    }
  });
  return pts;
};
/** A round loaf is never quite a circle. */
const roundEdge = (grow: number): Pt[] =>
  Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2, r = (ROUND.r + grow) * (1 + 0.012 * Math.sin(a * 2 + 0.8) + 0.007 * Math.sin(a * 5));
    return [ROUND.s + Math.cos(a) * r, ROUND.w + Math.sin(a) * r];
  });

/** The baked side under every stretch of the edge that faces us, lighter where it turns to the lamp. */
function side(c: Ctx, v: View, edge: Pt[], foot: Pt[], y0: number, y1: number, tone: (light: number) => string) {
  edge.forEach((a, i) => {
    const n = (i + 1) % edge.length, b = edge[n]!, dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz) || 1, out: P3 = [dz / long, 0, -dx / long];
    if (dot(out, EYE) <= 0) return;
    poly(c, [project(v, [a[0], y1, a[1]]), project(v, [b[0], y1, b[1]]), project(v, [foot[n]![0], y0, foot[n]![1]]), project(v, [foot[i]![0], y0, foot[i]![1]])], tone(out[0]), 0.8);
  });
}
/** From the shaded side of the round to the lit one. */
const between = (dark: [number, number, number], lit: [number, number, number]) => (l: number) => `rgb(${dark.map((d, i) => Math.round(mix(d, lit[i]!, Math.max(0, Math.min(1, (l + 0.75) / 1.6))))).join(" ")})`;
const blob = (x: number, z: number, r: number, squash: number, seed: number, m: number): Pt[] =>
  Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, w = r * (1 + m * Math.sin(a * 3 + seed) + m * 0.7 * Math.sin(a * 5 + seed * 3));
    return [x + Math.cos(a) * w, z + Math.sin(a) * w * squash];
  });

function sheet(c: Ctx, v: View) {
  const y = 0.05, map = (pts: Pt[]) => pts.map(([x, z]) => project(v, [x, y + H, z]));
  side(c, v, sheetEdge(0), sheetEdge(-0.01), y, y + H, (l) => (l > 0.5 ? "#c4752f" : "#a55a23"));
  poly(c, map(sheetEdge(0)), "#c4752f", 1);
  poly(c, map(sheetEdge(-0.035)), "#dc9743");
  poly(c, map(sheetEdge(-0.12)), "#e4a550");
  // Where the top browned less.
  for (let i = 0; i < 15; i++) poly(c, map(blob(((i % 5) - 2) * 0.58 + (rnd(i) - 0.5) * 0.2, (Math.floor(i / 5) - 1) * 0.6 + (rnd(i + 40) - 0.5) * 0.16, 0.2 + rnd(i + 80) * 0.12, 0.8, i, 0.16)), i % 2 ? "#efbd6c" : "#eab25f");
  // The dimples left by fingers: wide and shallow, no two alike, with a little shade on the near side and light on the far one.
  const spots: [number, number, number][] = [];
  for (let i = 0; spots.length < 74 && i < 700; i++) {
    const r = 0.05 + rnd(7 + i) * 0.045, x = (rnd(13 + i * 3) - 0.5) * 2 * (LONG - 0.14), z = (rnd(17 + i * 5) - 0.5) * 2 * (DEEP - 0.14);
    if (spots.every((q) => Math.hypot(q[0] - x, q[1] - z) > (q[2] + r) * 1.2)) spots.push([x, z, r]);
  }
  spots.forEach(([x, z, r], i) => {
    const seed = i * 2.3, squash = 0.62 + rnd(seed) * 0.3;
    poly(c, map(blob(x + r * 0.16, z + r * 0.2, r * 1.1, squash, seed, 0.07)), "#f3cb85");
    poly(c, map(blob(x, z, r, squash, seed, 0.07)), "#e3a754");
    poly(c, map(blob(x - r * 0.12, z - r * 0.14, r * 0.66, squash, seed + 1, 0.09)), "#d99848");
  });
  // Blisters that caught the heat.
  for (let i = 0; i < 95; i++) {
    const x = (rnd(230 + i) - 0.5) * 1.9 * LONG, z = (rnd(290 + i) - 0.5) * 1.88 * DEEP;
    if (spots.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.03)) continue;
    poly(c, map(blob(x, z, 0.008 + rnd(i * 9) * 0.012, 0.8, i, 0.15)), i % 3 ? "#c67a30" : "#f9dc9f");
  }
}

/** Theirs is smooth on top, an even brown, with small dark flecks. */
function round(c: Ctx, v: View) {
  const at = (pts: Pt[], y: number) => pts.map(([x, z]) => project(v, [x, y, z]));
  side(c, v, roundEdge(0), roundEdge(-0.06), 0, ROUND.h * 0.55, between([139, 76, 28], [186, 115, 48]));
  side(c, v, roundEdge(-0.035), roundEdge(0), ROUND.h * 0.55, ROUND.h, between([163, 96, 38], [205, 136, 66]));
  for (const [grow, up, fill] of [[-0.035, 0, "#c88240"], [-0.1, 0.02, "#d08c49"], [-0.2, 0.035, "#d69654"], [-0.36, 0.045, "#dba062"]] as const) poly(c, at(roundEdge(grow), ROUND.h + up), fill);
  const top = (x: number, z: number) => ROUND.h + 0.045 * (1 - Math.hypot(x, z) / ROUND.r);
  const on = (pts: Pt[], x: number, z: number) => pts.map(([a, b]) => project(v, [ROUND.s + a, top(x, z), ROUND.w + b]));
  // One soft light across it, and a few shallow hollows.
  poly(c, on(blob(0.14, 0.16, 0.3, 0.7, 2, 0.12), 0.14, 0.16), "#e2ac70");
  for (const [x, z, r] of [[-0.34, -0.12, 0.09], [0.02, -0.36, 0.08], [0.4, -0.14, 0.07], [-0.16, 0.34, 0.08], [-0.05, 0.02, 0.07]] as const) {
    poly(c, on(blob(x + 0.014, z + 0.02, r * 1.08, 0.7, r * 90, 0.1), x, z), "#e0aa6e");
    poly(c, on(blob(x, z, r, 0.7, r * 90, 0.1), x, z), "#cd8b4a");
  }
  for (let i = 0; i < 70; i++) {
    const a = rnd(500 + i) * Math.PI * 2, far = Math.sqrt(rnd(600 + i)) * (ROUND.r - 0.08), x = Math.cos(a) * far, z = Math.sin(a) * far;
    poly(c, on(blob(x, z, 0.006 + rnd(700 + i) * 0.009, 0.7, i, 0.2), x, z), i % 4 ? "#7a4420" : "#54602f");
  }
}

const PAN_S = LONG + 0.12, PAN_W = DEEP + 0.12, RIM = 0.17, LIP = 0.07;
function pan(c: Ctx, v: View, near: boolean) {
  const at = (s: number, y: number, w: number) => project(v, [s, y, w]);
  const ring = (g: number, y: number) => [at(-PAN_S - g, y, -PAN_W - g), at(PAN_S + g, y, -PAN_W - g), at(PAN_S + g, y, PAN_W + g), at(-PAN_S - g, y, PAN_W + g)];
  const inner = ring(0, RIM), foot = ring(-0.05, 0.02), outer = ring(LIP, RIM), under = ring(-0.03, 0);
  if (!near) {
    poly(c, outer, "#d5dae3", 5);
    poly(c, foot, "#a9b1c1");
    poly(c, [inner[3]!, inner[0]!, foot[0]!, foot[3]!], "#c3cad6");
    poly(c, [inner[2]!, inner[3]!, foot[3]!, foot[2]!], "#8f99ad");
    return;
  }
  // The near sides stand in front of the bread.
  poly(c, [outer[0]!, outer[1]!, under[1]!, under[0]!], "#77819a", 3);
  poly(c, [outer[1]!, outer[2]!, under[2]!, under[1]!], "#a9b1c1", 3);
  poly(c, [outer[0]!, outer[1]!, inner[1]!, inner[0]!], "#e4e8ee", 3);
  poly(c, [outer[1]!, outer[2]!, inner[2]!, inner[1]!], "#f3f5f8", 3);
}

const one: View = { x: 0, y: 0, k: 1 };
const ends = [
  ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0, RIM].map((y): P3 => [a * (PAN_S + LIP), y, b * (PAN_W + LIP)]))),
  ...roundEdge(0).flatMap(([x, z]) => [0, ROUND.h + 0.05].map((y): P3 => [x, y, z])),
].map((q) => project(one, q));
const room = { left: Math.min(...ends.map((q) => q[0])), right: Math.max(...ends.map((q) => q[0])), top: Math.min(...ends.map((q) => q[1])), bottom: Math.max(...ends.map((q) => q[1])) };

export function drawSheet(c: Ctx, w: number, h: number, shade: string, pad = 12) {
  c.clearRect(0, 0, w, h);
  const k = Math.max(0, Math.min((w - pad * 2) / (room.right - room.left + 0.25), (h - pad * 2) / (room.bottom - room.top + 0.1)));
  const v: View = { x: w / 2 - (k * (room.left - 0.25 + room.right)) / 2, y: h / 2 - (k * (room.top + room.bottom)) / 2, k };
  shadow(c, v, [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[a * PAN_S, 0, b * PAN_W] as P3, [a * (PAN_S + LIP), RIM, b * (PAN_W + LIP)] as P3])), shade);
  pan(c, v, false);
  sheet(c, v);
  pan(c, v, true);
  shadow(c, v, roundEdge(-0.03).flatMap(([x, z]): P3[] => [[x, 0, z], [x, ROUND.h, z]]), shade);
  round(c, v);
}
