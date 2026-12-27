/** A sheet of focaccia in its pan, cut into portions, with two lifted out onto the counter. */
import { depth, dot, EYE, mix, poly, project, rnd, shadow, type Ctx, type P3, type Pt, type View } from "./solid";

const S = 0.78, W = 0.72, H = 0.3;
const COLS = 4, ROWS = 3;
interface Portion { s: number; w: number; y: number; turn: number; col: number; row: number; id: number }

const portions: Portion[] = [];
for (let col = 0; col < COLS; col++) for (let row = 0; row < ROWS; row++) portions.push({ s: (col - (COLS - 1) / 2) * S, w: (row - (ROWS - 1) / 2) * W, y: 0.05, turn: 0, col, row, id: col * 10 + row });
const lift = (col: number, row: number, to: Partial<Portion>) => Object.assign(portions.find((p) => p.col === col && p.row === row)!, to);
lift(3, 0, { s: 2.3, w: -0.78, y: 0, turn: Math.PI + 0.26 });
lift(3, 1, { s: 2.42, w: 0.42, y: 0, turn: -0.16 });

const place = (p: Portion): ((x: number, y: number, z: number) => P3) => {
  const c = Math.cos(p.turn), s = Math.sin(p.turn);
  return (x, y, z) => [p.s + x * c - z * s, p.y + y, p.w + x * s + z * c];
};

/** The knife's edges are straight. The sheet's own outside edges are round and a little uneven. */
function outline(p: Portion, grow = 0): Pt[] {
  const hs = S / 2 - 0.006 + grow, hw = W / 2 - 0.006 + grow, n = N, pts: Pt[] = [];
  const outer = { front: p.col === COLS - 1, back: p.col === 0, near: p.row === 0, far: p.row === ROWS - 1 };
  const side = (a: Pt, b: Pt, out: boolean, seed: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / n, r = out && i > 0 ? Math.sin(Math.PI * t) * 0.018 + (rnd(p.id * 7 + seed + i) - 0.5) * 0.012 : 0;
      const nx = Math.sign(b[1] - a[1]), ny = -Math.sign(b[0] - a[0]);
      pts.push([mix(a[0], b[0], t) + nx * r, mix(a[1], b[1], t) + ny * r]);
    }
  };
  side([-hs, -hw], [hs, -hw], outer.near, 1);
  side([hs, -hw], [hs, hw], outer.front, 20);
  side([hs, hw], [-hs, hw], outer.far, 40);
  side([-hs, hw], [-hs, -hw], outer.back, 60);
  // Round the sheet's own corners.
  return pts.map(([x, z]) => {
    const cx = x > 0 ? outer.front : outer.back, cz = z > 0 ? outer.far : outer.near;
    const dx = hs - Math.abs(x), dz = hw - Math.abs(z), r = 0.2;
    if (!cx || !cz || dx > r || dz > r) return [x, z];
    const l = Math.hypot(r - dx, r - dz) || 1, f = Math.min(1, r / l);
    return [Math.sign(x) * (hs - r + (r - dx) * f), Math.sign(z) * (hw - r + (r - dz) * f)];
  });
}

const N = 8;
/** One side, standing under its stretch of the outline: baked, or cut to show pale crumb with a few small, uneven gaps. */
function side(c: Ctx, v: View, run: Pt[], at: (x: number, y: number, z: number) => P3, cut: boolean, light: boolean, seed: number) {
  const strip = (y0: number, y1: number, fill: string, wob = 0) => {
    const top = run.map(([x, z], i) => project(v, at(x, y1 + (wob && i > 0 && i < run.length - 1 ? (rnd(seed + i) - 0.5) * wob : 0), z)));
    const foot = run.map(([x, z]) => project(v, at(x, y0, z))).reverse();
    poly(c, [...top, ...foot], fill, 0.8);
  };
  if (!cut) {
    strip(0, H, light ? "#c4752f" : "#9d5320");
    strip(H * 0.3, H, light ? "#d58d40" : "#b46427", 0.07);
    return;
  }
  strip(0, H, light ? "#c98338" : "#a86427");
  strip(0.022, H - 0.03, light ? "#f0cf96" : "#e0b87c", 0.02);
  strip(0.045, H - 0.06, light ? "#fae6be" : "#efd09a", 0.03);
  const [a, b] = [run[0]!, run[run.length - 1]!];
  const holes: [t: number, y: number, r: number][] = [];
  for (let i = 0; holes.length < 20 && i < 90; i++) {
    const t = 0.08 + rnd(seed + i * 3) * 0.84, y = 0.075 + rnd(seed + i * 5 + 1) * (H - 0.16), r = 0.006 + rnd(seed + i * 7 + 2) ** 2.4 * 0.02;
    if (holes.every((h) => Math.hypot((h[0] - t) * S, h[1] - y) > (h[2] + r) * 1.5)) holes.push([t, y, r]);
  }
  for (const [fill, g, dy] of [[light ? "#f0d6a2" : "#dfb97c", 1, 0], [light ? "#e2bd80" : "#cda263", 0.6, 0.004]] as const) {
    c.beginPath();
    for (const [t, y, r] of holes) {
      for (let j = 0; j < 10; j++) {
        const q = (j / 10) * Math.PI * 2, rough = r * g * (0.72 + rnd(seed + t * 97 + j * 7) * 0.6), u = t + (Math.cos(q) * rough * 2) / S;
        const [x, yy] = project(v, at(mix(a[0], b[0], u), y + dy + Math.sin(q) * rough * 0.75, mix(a[1], b[1], u)));
        if (j) c.lineTo(x, yy);
        else c.moveTo(x, yy);
      }
      c.closePath();
    }
    c.fillStyle = fill;
    c.fill();
  }
}

function portion(c: Ctx, v: View, p: Portion) {
  const at = place(p), hs = S / 2 - 0.006, hw = W / 2 - 0.006, top = outline(p);
  const map = (pts: Pt[], y = H) => pts.map(([x, z]) => project(v, at(x, y, z)));
  const baked = [p.row === 0, p.col === COLS - 1, p.row === ROWS - 1, p.col === 0];
  const ways: Pt[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  ways.forEach(([nx, nz], i) => {
    const c0 = Math.cos(p.turn), s0 = Math.sin(p.turn), n: P3 = [nx * c0 - nz * s0, 0, nx * s0 + nz * c0];
    if (dot(n, EYE) <= 0) return;
    // Between two portions still in the pan there's only a dark line where the knife went.
    const beside = p.y > 0 && portions.some((o) => o.y > 0 && o.col === p.col + nx && o.row === p.row + nz);
    const [a, b] = [top[i * N]!, top[((i + 1) * N) % top.length]!];
    if (beside) return poly(c, [at(a[0], 0, a[1]), at(a[0], H, a[1]), at(b[0], H, b[1]), at(b[0], 0, b[1])].map((q) => project(v, q)), "#8f4a1c", 1);
    side(c, v, [...top.slice(i * N, i * N + N), top[((i + 1) * N) % top.length]!], at, !baked[i], n[0] > 0.5, p.id * 31 + i * 11);
  });
  poly(c, map(top), "#c4752f", 1);
  poly(c, map(outline(p, -0.028)), "#dc9743");
  // Where the top browned less.
  const blob = (x: number, z: number, r: number, squash: number, seed: number, m: number): Pt[] => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, w = r * (1 + m * Math.sin(a * 3 + seed) + m * 0.7 * Math.sin(a * 5 + seed * 3));
    return [x + Math.cos(a) * w, z + Math.sin(a) * w * squash];
  });
  const e = Math.min(hs, hw);
  poly(c, map(blob(0, 0, e * 0.8, 0.95, p.id, 0.1)), "#e8ad58");
  poly(c, map(blob((rnd(p.id) - 0.5) * 0.16, (rnd(p.id + 1) - 0.5) * 0.14, e * 0.46, 0.8, p.id + 2, 0.18)), "#f1c274");
  // The dimples left by fingers: wide and shallow, no two alike, with a little shade on the near side and light on the far one.
  const spots: [number, number, number][] = [];
  for (let i = 0; spots.length < 7 && i < 60; i++) {
    const r = 0.05 + rnd(p.id * 7 + i) * 0.045, x = (rnd(p.id * 13 + i * 3) - 0.5) * 2 * (hs - 0.11), z = (rnd(p.id * 17 + i * 5) - 0.5) * 2 * (hw - 0.11);
    if (spots.every((q) => Math.hypot(q[0] - x, q[1] - z) > (q[2] + r) * 1.15)) spots.push([x, z, r]);
  }
  spots.forEach(([x, z, r], i) => {
    const seed = i * 2.3 + p.id, squash = 0.62 + rnd(seed) * 0.3;
    poly(c, map(blob(x + r * 0.16, z + r * 0.2, r * 1.1, squash, seed, 0.07)), "#f3cb85");
    poly(c, map(blob(x, z, r, squash, seed, 0.07)), "#e3a754");
    poly(c, map(blob(x - r * 0.12, z - r * 0.14, r * 0.66, squash, seed + 1, 0.09)), "#dc9c48");
  });
  // Blisters that caught the heat.
  for (let i = 0; i < 9; i++) {
    const x = (rnd(p.id * 23 + i) - 0.5) * 1.8 * hs, z = (rnd(p.id * 29 + i) - 0.5) * 1.8 * hw;
    if (spots.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.03)) continue;
    poly(c, map(blob(x, z, 0.008 + rnd(p.id + i * 9) * 0.012, 0.8, i, 0.15)), i % 3 ? "#c67a30" : "#f9dc9f");
  }
}

const PAN_S = (COLS * S) / 2 + 0.12, PAN_W = (ROWS * W) / 2 + 0.12, RIM = 0.17, LIP = 0.07;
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
  ...portions.flatMap((p) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0, H].map((y) => place(p)((a * S) / 2, y, (b * W) / 2))))),
].map((q) => project(one, q));
const room = { left: Math.min(...ends.map((q) => q[0])), right: Math.max(...ends.map((q) => q[0])), top: Math.min(...ends.map((q) => q[1])), bottom: Math.max(...ends.map((q) => q[1])) };

export function drawSheet(c: Ctx, w: number, h: number, shade: string, pad = 12) {
  c.clearRect(0, 0, w, h);
  const k = Math.max(0, Math.min((w - pad * 2) / (room.right - room.left + 0.25), (h - pad * 2) / (room.bottom - room.top + 0.1)));
  const v: View = { x: w / 2 - (k * (room.left - 0.25 + room.right)) / 2, y: h / 2 - (k * (room.top + room.bottom)) / 2, k };
  shadow(c, v, [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[a * PAN_S, 0, b * PAN_W] as P3, [a * (PAN_S + LIP), RIM, b * (PAN_W + LIP)] as P3])), shade);
  const inPan = portions.filter((p) => p.y > 0), out = portions.filter((p) => p.y === 0);
  const back = (a: Portion, b: Portion) => depth([a.s, 0, a.w]) - depth([b.s, 0, b.w]);
  pan(c, v, false);
  for (const p of inPan.sort(back)) portion(c, v, p);
  pan(c, v, true);
  for (const p of out.sort(back)) {
    const at = place(p);
    shadow(c, v, outline(p).flatMap(([x, z]) => [at(x, 0, z), at(x, H, z)]), shade);
    portion(c, v, p);
  }
}
