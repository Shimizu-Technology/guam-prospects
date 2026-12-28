/** One square loaf and every slice it's cut into. `p` runs from 0, whole, through 1, thick slices, to 2, sandwich slices. */
import { dot, ease, EYE, FAR, LIGHT, mix, poly, project, rnd, span, type Pt, type P3, type View, type Ctx } from "./solid";

/* ---------- The outline of a slice: square, with soft shoulders that lean out over the sides. ---------- */
export const OUT: Pt[] = (() => {
  // Cubic pieces, right half, from the middle of the foot up to the middle of the crown.
  const half: [Pt, Pt, Pt, Pt][] = [
    [[0, 0], [0.2, -0.004], [0.3, 0], [0.385, 0.004]],
    [[0.385, 0.004], [0.43, 0.006], [0.452, 0.03], [0.455, 0.08]],
    [[0.455, 0.08], [0.458, 0.3], [0.448, 0.46], [0.458, 0.62]],
    [[0.458, 0.62], [0.463, 0.665], [0.505, 0.69], [0.512, 0.77]],
    [[0.512, 0.77], [0.522, 0.9], [0.44, 0.985], [0.32, 1.0]],
    [[0.32, 1.0], [0.2, 1.02], [0.1, 1.026], [0, 1.026]],
  ];
  const n = [3, 5, 5, 6, 9, 4];
  const right: Pt[] = [];
  half.forEach(([a, b, c, d], i) => {
    for (let j = 0; j < n[i]!; j++) {
      const t = j / n[i]!, u = 1 - t;
      const q = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
      right.push([q(0), q(1)]);
    }
  });
  right.push([0, 1.026]);
  const left = right.slice(1, -1).reverse().map(([x, y]): Pt => [-x * 0.99, y * (1 - 0.012 * Math.sin(y * 3))]);
  return [...right, ...left];
})();
const NORMALS: Pt[] = OUT.map((_, i) => {
  const a = OUT[i]!, b = OUT[(i + 1) % OUT.length]!;
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [dy / l, -dx / l];
});
/** The outline moved inwards by d. */
const inset = (d: number): Pt[] => OUT.map((p, i) => {
  const a = NORMALS[(i + OUT.length - 1) % OUT.length]!, b = NORMALS[i]!;
  const nx = a[0] + b[0], ny = a[1] + b[1], l = Math.hypot(nx, ny) || 1;
  return [p[0] - (nx / l) * d, p[1] - (ny / l) * d];
});
const RIM = inset(0.03), WARM = inset(0.052), CREAM = inset(0.088);

/* ---------- Where each slice stands ---------- */
export const GRID = 4;
export const THIN = 14, T = 0.172;
const H = 1.026;
/** The end of the loaf, crust on its front. */
const HEEL = 0.1;
export const PIECES = THIN + 1;
const LEN = THIN * T + HEEL;
export const thickOf = (i: number) => (i === THIN ? HEEL : T);
interface Pose { s: number; y: number; lean: number; turn: number; w: number }

const same = (i: number): Pose => ({ s: -LEN / 2 + i * T, y: 0, lean: 0, turn: 0, w: 0 });
/** Slices that lean back, each on the one behind it. */
function fan(count: number, thick: number, start: number, leans: number[], turns: number[], shift: number[]): Pose[] {
  const out: Pose[] = [];
  let s = start, front = start, prev = 0;
  for (let i = 0; i < count; i++) {
    const lean = leans[i] ?? 0;
    if (i > 0) {
      // Its top edge rests on the face of the slice behind.
      s = lean === 0 ? front : front + H * Math.sin(lean) - (H * Math.cos(lean) - thick * Math.sin(prev)) * Math.tan(prev);
    }
    out.push({ s, y: 0, lean, turn: turns[i] ?? 0, w: shift[i] ?? 0 });
    front = s + thick * Math.cos(lean);
    prev = lean;
  }
  return out;
}
const THICK = fan(7, T * 2, -2.0, [0, 0, 0, 0.16, 0.36, 0.62, 1.2], [0, 0, 0, 0.02, -0.03, 0.05, -0.1], [0, 0, 0, 0.0, 0.02, -0.02, 0.04]);
const SLIM = fan(THIN, T, -2.05, [0, 0, 0, 0, 0, 0, 0.08, 0.17, 0.27, 0.38, 0.5, 0.64, 0.84, 1.2], [0, 0, 0, 0, 0, 0, 0.01, 0.0, -0.02, 0.01, 0.03, -0.02, 0.04, -0.12], [0, 0, 0, 0, 0, 0, 0, 0.01, 0, -0.01, 0.02, 0, -0.03, 0.05]);

const blend = (a: Pose, b: Pose, t: number): Pose => ({ s: mix(a.s, b.s, t), y: mix(a.y, b.y, t), lean: mix(a.lean, b.lean, t), turn: mix(a.turn, b.turn, t), w: mix(a.w, b.w, t) });

export function pose(i: number, p: number): Pose {
  if (i === THIN) {
    // The heel tips forward and lies on the counter, crust down.
    const a = same(i), t = ease(p / 0.8), u = ease((p - 0.05) / 0.75);
    const z = Math.min(1, Math.max(0, p - 1));
    return { s: mix(a.s, 0.42 + z * 0.1, u) + Math.sin(Math.PI * u) * 0.5, y: HEEL * Math.sin((Math.PI / 2) * t), lean: (-Math.PI / 2) * t, turn: mix(0, 0.5, u), w: mix(0, -1.5, u) };
  }
  const whole = same(i);
  const j = Math.floor(i / 2), a = THICK[j]!, second = i % 2;
  const thick: Pose = { ...a, s: a.s + second * T * Math.cos(a.lean), y: second * T * Math.sin(a.lean) };
  if (p <= 1) {
    // The front slice goes first.
    const lag = 0.12 + (6 - j) * 0.07;
    return blend(whole, thick, ease((p - lag) / (1 - lag)));
  }
  const lag = ((THIN - 1 - i) / THIN) * 0.4;
  return blend(thick, SLIM[i]!, ease((Math.min(p, 2) - 1 - lag) / (1 - lag)));
}

type Place = (a: number, x: number, y: number) => P3;
export function placer(q: Pose): Place {
  const c = Math.cos(q.lean), s = Math.sin(q.lean), ct = Math.cos(q.turn), st = Math.sin(q.turn);
  return (a, x, y) => {
    const ds = a * c - y * s, h = q.y + a * s + y * c;
    return [q.s + ds * ct - x * st, h, q.w + ds * st + x * ct];
  };
}
const turned = (q: Pose, n: P3): P3 => { // n is in the slice's own a, y, x
  const c = Math.cos(q.lean), s = Math.sin(q.lean), ct = Math.cos(q.turn), st = Math.sin(q.turn);
  const ds = n[0] * c - n[1] * s, h = n[0] * s + n[1] * c;
  return [ds * ct - n[2] * st, h, ds * st + n[2] * ct];
};

/** Half the width of the slice at each height, and its height at each width, read off the outline. */
const halfAt = (y: number) => { let best = 0.455; for (let i = 1; i < OUT.length / 2; i++) { const a = OUT[i]!, b = OUT[i + 1]!; if (a[1] <= y && b[1] >= y && a[0] > 0.3) best = mix(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1)); } return best; };
const TOP = [0.93, 1.02, 1.026, 1.02, 0.93];
const cell = (gx: number, gy: number): Pt => { const y = (gy / GRID) * TOP[gx]!; return [((gx / GRID) * 2 - 1) * (gy === 0 ? 0.43 : halfAt(y)), y]; };
export const CELLS = Array.from({ length: GRID + 1 }, (_, x) => Array.from({ length: GRID + 1 }, (_, y) => cell(x, y)));

/* ---------- Colour ---------- */
export const CRUST = ["#8f4a1b", "#b46427", "#cb7f34", "#dd9a48", "#edb666"];
const GLOW = "#f7cf8b";

/* The holes in the crumb, the same on both sides of a cut. */
interface Hole { x: number; y: number; a: number; b: number; r: number }
const HOLES: Hole[][] = Array.from({ length: PIECES + 1 }, (_, f) => {
  const out: Hole[] = [];
  for (let i = 0; out.length < 78 && i < 700; i++) {
    const n = f * 1000 + i * 7;
    const x = (rnd(n) - 0.5) * 0.8, y = 0.1 + rnd(n + 1) * 0.83;
    const size = Math.pow(rnd(n + 2), 2.6);
    const a = 0.0075 + size * 0.03, b = a * (0.42 + rnd(n + 3) * 0.3);
    if (out.some((h) => Math.hypot(h.x - x, h.y - y) < h.a + a + 0.014)) continue;
    // Bubbles stretch up and outwards, the way the dough rose.
    out.push({ x, y, a, b, r: Math.PI / 2 - x * 1.5 + (rnd(n + 4) - 0.5) * 0.9 });
  }
  return out;
});

/** A soft patch that follows the shape of the slice. */
const patch = (rx: number, ry: number, cy0: number, seed: number, m = 0.05): Pt[] => Array.from({ length: 40 }, (_, i) => {
  const t = (i / 40) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), w = 1 + m * Math.sin(t * 3 + seed) + m * 0.6 * Math.sin(t * 7 + seed * 2);
  return [Math.sign(x) * Math.abs(x) ** 0.55 * rx * w, cy0 + Math.sign(y) * Math.abs(y) ** 0.55 * ry * w];
});

/* ---------- The same face, shared out among its cubes ---------- */
/** What a cube keeps of the slice's face: each part's outline, with 0 to 1 across the cube and 0 to 1 up it. */
export interface Skin { layers: (Pt[] | null)[]; holes: Pt[][]; pits: Pt[][]; edge: boolean }
const LAYERS = [RIM, WARM, CREAM];
/** The part of a shape inside a cell. The cell has four straight sides. */
function within(shape: Pt[], box: Pt[]): Pt[] {
  let out = shape;
  for (let i = 0; i < 4 && out.length; i++) {
    const [ax, ay] = box[i]!, [bx, by] = box[(i + 1) % 4]!;
    const side = ([x, y]: Pt) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const was = out;
    out = [];
    was.forEach((p, j) => {
      const q = was[(j + 1) % was.length]!, a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if (a >= 0 !== b >= 0) out.push([mix(p[0], q[0], a / (a - b)), mix(p[1], q[1], a / (a - b))]);
    });
  }
  return out;
}
/** Where a point is in a cell, found by stepping closer. */
function inCell([x, y]: Pt, [a, b, d, e]: [Pt, Pt, Pt, Pt]): Pt {
  let u = 0.5, w = 0.5;
  for (let i = 0; i < 6; i++) {
    const at = (k: 0 | 1) => mix(mix(a[k], b[k], u), mix(e[k], d[k], u), w);
    const du = (k: 0 | 1) => mix(b[k] - a[k], d[k] - e[k], w), dw = (k: 0 | 1) => mix(e[k], d[k], u) - mix(a[k], b[k], u);
    const ex = x - at(0), ey = y - at(1), det = du(0) * dw(1) - du(1) * dw(0) || 1;
    u += (ex * dw(1) - ey * dw(0)) / det;
    w += (ey * du(0) - ex * du(1)) / det;
  }
  return [u, w];
}
const skins = new Map<number, Skin>();
export function skinOf(cut: number, gx: number, gy: number): Skin {
  const key = (cut * GRID + gx) * GRID + gy, had = skins.get(key);
  if (had) return had;
  const box: [Pt, Pt, Pt, Pt] = [CELLS[gx]![gy]!, CELLS[gx + 1]![gy]!, CELLS[gx + 1]![gy + 1]!, CELLS[gx]![gy + 1]!];
  const part = (shape: Pt[]) => { const p = within(shape, box); return p.length > 2 ? p.map((q) => inCell(q, box)) : null; };
  const oval = (h: Hole, g: number, d: number): Pt[] => Array.from({ length: 7 }, (_, i) => {
    const t = (i / 7) * Math.PI * 2, ex = Math.cos(t) * h.a * g, ey = Math.sin(t) * h.b * g;
    return [h.x + ex * Math.cos(h.r) - ey * Math.sin(h.r) + d * 0.8, h.y + ex * Math.sin(h.r) + ey * Math.cos(h.r) + d];
  });
  const some = (list: (Pt[] | null)[]) => list.filter((q): q is Pt[] => q !== null);
  const edge = gx === 0 || gy === 0 || gx === GRID - 1 || gy === GRID - 1;
  // Only the holes near this cell can reach into it.
  const near = HOLES[cut]!.filter((h) => { const [u, w] = inCell([h.x, h.y], box); return Math.abs(u - 0.5) < 0.72 && Math.abs(w - 0.5) < 0.72; });
  const skin: Skin = {
    edge,
    // Away from the crust it's cream all over.
    layers: [...(edge ? LAYERS.map(part) : [null, null, null]), part(patch(0.32, 0.36, 0.54, cut * 1.7, 0.06))],
    holes: some(near.map((h) => part(oval(h, 1, 0)))),
    pits: some(near.filter((h) => h.a > 0.014).map((h) => part(oval(h, 0.66, h.a * 0.2)))),
  };
  skins.set(key, skin);
  return skin;
}
/** Works out the next slice's worth, so the first cut into cubes doesn't have to do them all at once. */
let next = 0;
export function getSkinsReady() {
  if (next > PIECES) return;
  for (let i = 0; i < GRID * GRID; i++) skinOf(next, Math.floor(i / GRID), i % GRID);
  next++;
}
/** The colors of a cut face, from the edge in: crust, rim, warm, cream, middle, holes, and the deep of the holes. In shade, in half light and in the light. */
export const CUT = [
  ["#8f4a1b", "#b97c3a", "#c99a5a", "#d9ae6c", "#e0ba7c", "#c4934f", "#a8743a"],
  ["#b46427", "#d99a4b", "#e6bf80", "#f3d9a8", "#f6dfb3", "#d9ae6c", "#bd8443"],
  ["#b46427", "#d99a4b", "#f2d29a", "#fbe9c4", "#fdf0d3", "#e9c488", "#cf9c58"],
];

function face(c: Ctx, v: View, at: Place, a: number, cut: number, crusty: boolean, lit: number, grid: number, r = 1) {
  const map = (o: Pt[]) => o.map(([x, y]) => project(v, at(a, x * r, y * r)));
  if (crusty) {
    // The baked end: pale in the middle, darker where it met the corners of the pan.
    poly(c, map(OUT), CRUST[2]!);
    poly(c, map(inset(0.035)), CRUST[3]!);
    poly(c, map(patch(0.37, 0.41, 0.5, 1)), "#e5a857");
    poly(c, map(patch(0.27, 0.3, 0.53, 4, 0.08)), CRUST[4]!);
    for (let i = 0; i < 26; i++) {
      const x = (rnd(i + 700) - 0.5) * 0.74, y = 0.1 + rnd(i + 740) * 0.8, l = 0.012 + rnd(i + 760) * 0.02;
      poly(c, map([[x - l, y], [x, y + l * 0.45], [x + l, y + l * 0.1], [x, y - l * 0.4]]), rnd(i + 780) > 0.5 ? CRUST[3]! : i % 3 ? GLOW : CRUST[2]!);
    }
    return;
  }
  poly(c, map(OUT), CRUST[1]!);
  poly(c, map(RIM), "#d99a4b");
  poly(c, map(WARM), lit > 0.55 ? "#f2d29a" : "#e6bf80");
  poly(c, map(CREAM), lit > 0.55 ? "#fbe9c4" : "#f3d9a8");
  poly(c, map(patch(0.32, 0.36, 0.54, cut * 1.7, 0.06)), lit > 0.55 ? "#fdf0d3" : "#f6dfb3");
  const tone = lit > 0.55 ? "#e9c488" : "#d9ae6c";
  const deep = lit > 0.55 ? "#cf9c58" : "#bd8443";
  const oval = (h: Hole, g: number, dx: number, dy: number) => {
    const cr = Math.cos(h.r), sr = Math.sin(h.r);
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * Math.PI * 2, ex = Math.cos(t) * h.a * g, ey = Math.sin(t) * h.b * g;
      const [X, Y] = project(v, at(a, h.x + ex * cr - ey * sr + dx, h.y + ex * sr + ey * cr + dy));
      if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
    }
    c.closePath();
  };
  c.beginPath(); HOLES[cut]!.forEach((h) => oval(h, 1, 0, 0)); c.fillStyle = tone; c.fill();
  c.beginPath(); HOLES[cut]!.forEach((h) => h.a > 0.014 && oval(h, 0.66, h.a * 0.16, h.a * 0.2)); c.fillStyle = deep; c.fill();
  if (grid > 0) {
    c.beginPath();
    for (let g = 1; g < GRID; g++) {
      for (let j = 0; j < GRID * grid; j++) {
        const t = Math.min(1, GRID * grid - j);
        const down = [CELLS[g]![GRID - j]!, CELLS[g]![GRID - j - 1]!], over = [CELLS[j]![g]!, CELLS[j + 1]![g]!];
        for (const [m, n] of [down, over]) { c.moveTo(...project(v, at(a, m![0], m![1]))); c.lineTo(...project(v, at(a, mix(m![0], n![0], t), mix(m![1], n![1], t)))); }
      }
    }
    c.strokeStyle = "#a95a23"; c.lineWidth = Math.max(1, v.k * 0.008); c.stroke();
  }
}

/** Slices that still stand tight together are one piece of loaf. */
export const tight = (i: number, p: number) => {
  if (i < 0 || i >= PIECES - 1) return false;
  const a = pose(i, p), b = pose(i + 1, p);
  return Math.abs(a.lean - b.lean) < 0.004 && Math.abs(a.turn - b.turn) < 0.002 && Math.abs(Math.hypot(a.s - b.s, a.y - b.y, a.w - b.w) - T) < 0.004;
};

export function piece(c: Ctx, v: View, i: number, last: number, p: number, grid: number) {
  const q = pose(i, p), at = placer(q);
  const n: P3 = turned(q, [1, 0, 0]);
  const front = dot(n, EYE) > 0;
  const a0 = 0, a1 = (last - i) * T + thickOf(last);
  const whole = 1 - span(p, 0, 0.5);
  // The baked ends are rounded off.
  const round = (a: number) => {
    const g = i * T + a, e = Math.min(g, LEN - g), end = g < LEN / 2 ? 1 : i === THIN ? 1 : whole;
    return e < 0.09 ? 1 - 0.05 * end * (1 - e / 0.09) ** 2 : 1;
  };
  // The crust round the edge, in flat tones by how it turns to the light. The tones meet in a wavering line, like ink.
  const N = OUT.length;
  const tones = NORMALS.map(([nx, ny], k) => {
    const world = turned(q, [0, ny, nx]);
    // Seen from where the eye is, not only from its direction, or a rounded corner folds back on itself.
    const [x, y] = OUT[k]!, [px, py, pw] = at(a1 / 2, x, y);
    if (dot(world, [EYE[0] * FAR - px, EYE[1] * FAR - py, EYE[2] * FAR - pw]) <= 0) return -1;
    const l = dot(world, LIGHT);
    return l > 0.8 ? 4 : l > 0.52 ? 3 : l > 0.16 ? 2 : l > -0.12 ? 1 : 0;
  });
  const count = 3 + (last - i) * 3;
  const steps = [...Array.from({ length: count + 1 }, (_, j) => mix(a0, a1, j / count)), ...(i === 0 ? [0.02, 0.05] : []), ...(last === THIN ? [a1 - 0.02, a1 - 0.05, a1 - 0.08] : [])].sort((x, y) => x - y);
  const along = (u: number, a: number): Pt => { const k = Math.floor(u), [x0, y0] = OUT[(k + N) % N]!, [x1, y1] = OUT[(k + 1 + N) % N]!; const r = round(a); return project(v, at(a, mix(x0, x1, u - k) * r, mix(y0, y1, u - k) * r)); };
  const edge = { from: 0, to: 0 };
  const waver = (k: number, a: number) => { const t = i * T + a; return 0.5 * Math.sin(t * 5.1 + k * 2.3) + 0.3 * Math.sin(t * 12.7 + k * 5.9); };
  const band = (from: number, to: number, soft0: boolean, soft1: boolean, fill: string, amp = 1) => {
    const inside = (u: number) => Math.min(edge.to, Math.max(edge.from, u));
    const e0 = (a: number) => inside(from + (soft0 ? waver(from, a) * amp : 0)), e1 = (a: number) => Math.max(e0(a), inside(to + (soft1 ? waver(to, a) * amp : 0)));
    // Laid in short lengths, so a rounded end is round all the way across.
    const arc = (a: number): Pt[] => { const out = [along(e0(a), a)]; for (let k = Math.ceil(e0(a) + 0.01); k < e1(a); k++) out.push(along(k, a)); out.push(along(e1(a), a)); return out; };
    let back = arc(steps[0]!);
    for (const a of steps.slice(1)) { const next = arc(a); poly(c, [...back, ...[...next].reverse()], fill, 0.8); back = next; }
  };
  const first = tones.findIndex((t, k) => t >= 0 && tones[(k + N - 1) % N]! < 0);
  if (first >= 0) {
    const runs: { from: number; to: number; tone: number }[] = [];
    for (let j = 0; j < N; j++) { const t = tones[(first + j) % N]!; if (t < 0) break; const r = runs[runs.length - 1]; if (r && r.tone === t) r.to++; else runs.push({ from: first + j, to: first + j + 1, tone: t }); }
    edge.from = runs[0]!.from;
    edge.to = runs[runs.length - 1]!.to;
    // The whole side goes down first in one tone, so no seam can show the counter.
    band(runs[0]!.from, runs[runs.length - 1]!.to, false, false, CRUST[Math.max(1, runs[0]!.tone)]!);
    runs.forEach((r, j) => band(r.from, r.to, j > 0, j < runs.length - 1, CRUST[r.tone]!));
    const top = runs.find((r) => r.tone === 4);
    if (top && top.to - top.from > 5) band(top.from + 1.6, top.from + 3.4, true, true, GLOW, 1.5);
  }
  // Freckles in the crust.
  const freckle = (k: number, a: number, len: number, wide: number, fill: string) => { if (a < 0.03 || a + len > a1 - 0.02) return; poly(c, [along(k, a), along(k + wide, a + len * 0.3), along(k + wide * 0.8, a + len * 0.75), along(k, a + len), along(k - wide * 0.7, a + len * 0.5)], fill); };
  if (v.k > 60) for (let m = 0; m < (last - i + 1) * 9; m++) {
    const g = i * 91 + m, j = Math.floor(rnd(g) * N), t = tones[j]!;
    if (t < 1 || tones[(j + 1) % N]! < 1 || tones[(j + N - 1) % N]! < 1) continue;
    freckle(j + rnd(g + 5), rnd(g + 9) * a1, 0.02 + rnd(g + 2) * 0.045, 0.1 + rnd(g + 3) * 0.12, t === 4 ? (rnd(g + 4) > 0.45 ? GLOW : CRUST[3]!) : t === 3 ? CRUST[rnd(g + 4) > 0.5 ? 4 : 2]! : CRUST[t + (rnd(g + 4) > 0.4 ? 1 : -1)]!);
  }
  const lit = dot(front ? n : ([-n[0], -n[1], -n[2]] as P3), LIGHT);
  if (front) face(c, v, at, a1, last + 1, last === THIN, lit, grid, round(a1));
  else face(c, v, at, 0, i, i === 0, lit, grid, round(0));
}
