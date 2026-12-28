/** The same slices cut across into croutons, on their way from the loaf to the bag. */
import { CELLS, CRUST, CUT, GRID, PIECES, placer, pose, skinOf, THIN, thickOf } from "./slices";
import { clamp, crossed, depth, dot, ease, EYE, facing, LIGHT, mix, poly, project, rnd, span, sub, type Pt, type P3, type View, type Ctx } from "./solid";

/* The bag, seen from the front: x across, y up, from the middle of its foot. */
const FILL = 1.24;
const bagHalf = (y: number) => {
  const pts: Pt[] = [[0, 0.84], [0.12, 0.93], [0.4, 0.98], [0.8, 0.94], [1.15, 0.8], [1.45, 0.5], [1.7, 0.16], [1.8, 0.1]];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i]![0]) { const a = pts[i - 1]!, b = pts[i]!; return mix(a[1], b[1], ease((y - a[0]) / (b[0] - a[0]))); }
  return 0.1;
};
interface Rest { x: number; y: number; z: number; inside: boolean; size: number }
/** Where every cube comes to rest: most of them in the bag, the others on the counter in front of it. */
const RESTS: Rest[] = (() => {
  const inBag: Rest[] = [];
  const S = 0.215;
  for (let z = 2; z >= 0; z--) for (let r = 0; r < 7; r++) {
    const y = 0.13 + r * 0.17, w = bagHalf(y) - 0.13, n = Math.max(3, Math.round((w * 2) / 0.205) + 1);
    for (let i = 0; i < n; i++) {
      const k = z * 1000 + r * 40 + i;
      const x = -w + (2 * w * (i + (r % 2 ? 0.1 : -0.06) + (rnd(k) - 0.5) * 0.5)) / (n - 1);
      if (y > FILL - 0.25 + 0.2 * Math.cos(x * 2) && rnd(k + 3) > 0.7) continue;
      inBag.push({ x: Math.max(-w, Math.min(w, x)), y: y + (rnd(k + 1) - 0.5) * 0.07, z: -0.28 + (2 - z) * 0.26 + (rnd(k + 2) - 0.5) * 0.08, inside: true, size: S * (0.86 + rnd(k + 4) * 0.24) });
    }
  }
  const out: Rest[] = [];
  const loose: [number, number, number][] = [[-1.2, 0, 0.0], [-1.42, 0, 0.16], [-1.3, 0.18, 0.08], [-1.12, 0, 0.3], [-1.62, 0, 0.02], [-0.92, 0, 0.5], [-1.36, 0, 0.5], [1.2, 0, 0.1], [1.44, 0, 0.02], [1.33, 0.18, 0.08], [1.12, 0, 0.38], [1.6, 0, 0.26], [0.84, 0, 0.55], [1.38, 0, 0.42], [1.78, 0, 0.02], [-1.78, 0, 0.34], [0.3, 0, 0.62], [-0.45, 0, 0.6]];
  loose.forEach(([x, y, z], i) => out.push({ x, y: y + 0.1, z, inside: false, size: S * (0.9 + rnd(i + 900) * 0.2) }));
  const total = PIECES * GRID * GRID, list: Rest[] = [];
  for (let i = 0; i < total; i++) {
    // The front slices' cubes land last, on top and outside.
    if (i >= total - out.length) list.push(out[i - (total - out.length)]!);
    else list.push(inBag[Math.min(inBag.length - 1, Math.floor((i / (total - out.length)) * inBag.length))]!);
  }
  return list;
})();
const CRUMBY = ["#c5873a", "#dfa450", "#f1c878"], CRUSTY = ["#a85a22", "#c4762f", "#dd9a48"];
const CREAMY = ["#d9ae6c", "#f3d9a8", "#fbe9c4"];
const hex = (a: string, b: string, t: number) => { const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(mix(n(a, i), n(b, i), t))).join(" ")})`; };

const BOX: [number[], P3][] = [
  [[1, 3, 7, 5], [1, 0, 0]], [[0, 4, 6, 2], [-1, 0, 0]], [[4, 5, 7, 6], [0, 1, 0]], [[0, 2, 3, 1], [0, -1, 0]], [[2, 6, 7, 3], [0, 0, 1]], [[0, 1, 5, 4], [0, 0, -1]],
]; // corners: bit 0 front, bit 1 across, bit 2 up

/** Their bag holds some neat cubes and more torn ones. */
const torn = (id: number) => rnd(id * 1.7 + 3) < 0.62;

export interface Cube { at: P3[]; crust: boolean[]; toast: number; d: number; inside: boolean; done: number; id: number; c: P3 }
export function cube(i: number, gx: number, gy: number, p: number): Cube {
  const id = i * GRID * GRID + gx * GRID + gy, rest = RESTS[id]!;
  const at = placer(pose(i, 2));
  const lag = 0.26 * (1 - Math.min(1, i / THIN)) + 0.12 * (1 - gy / GRID) + 0.08 * rnd(id);
  const t = clamp((p - 2.28) / 0.66 * 1.46 - lag);
  const e = ease(t), sp1 = ease(t * 1.6);
  const s = rest.size / 2;
  const a1 = rnd(id + 1) * 6.28, a2 = (rnd(id + 2) - 0.5) * (rest.inside ? 1.5 : 0.0);
  const spin = (1 - e) * (3 + rnd(id + 5) * 3);
  const c1 = Math.cos(a1 + spin), s1 = Math.sin(a1 + spin), c2 = Math.cos(a2 + spin * 0.7), s2 = Math.sin(a2 + spin * 0.7);
  const end = facing(rest.x, rest.y, rest.z);
  const start: P3[] = [], cor = CELLS;
  for (let b = 0; b < 8; b++) { const [x, y] = cor[gx + ((b >> 1) & 1)]![gy + (b >> 2)]!; start.push(at(b & 1 ? thickOf(i) : 0, x, y)); }
  const mid0: P3 = [0, 1, 2].map((k) => start.reduce((m, q) => m + q[k]!, 0) / 8) as P3;
  const mid: P3 = [mix(mid0[0], end[0], e), mix(mid0[1], end[1], e) + Math.sin(Math.PI * e) * (0.2 + rnd(id + 6) * 0.35), mix(mid0[2], end[2], e)];
  const crumble = span(p, 3.02 + rnd(id + 8) * 0.3, 3.35 + rnd(id + 8) * 0.4);
  const size = s * (1 - crumble);
  const pts = start.map((q, b): P3 => {
    const j = (n: number) => size * (torn(id) ? 0.66 + rnd(id * 31 + b * 7 + n) * 0.5 : 0.84 + rnd(id * 31 + b * 7 + n) * 0.3);
    const l: P3 = [(b & 1 ? 1 : -1) * j(0), (b >> 2 ? 1 : -1) * j(1), (b >> 1 & 1 ? 1 : -1) * j(2)];
    const y = l[1] * c2 - l[2] * s2, z = l[1] * s2 + l[2] * c2;
    const r: P3 = [l[0] * c1 - z * s1, y, l[0] * s1 + z * c1];
    return [mid[0] + mix(q[0] - mid0[0], r[0], sp1), mid[1] + mix(q[1] - mid0[1], r[1], sp1), mid[2] + mix(q[2] - mid0[2], r[2], sp1)];
  });
  return { at: pts, crust: [i === THIN, i === 0, gy === GRID - 1, gy === 0, gx === GRID - 1, gx === 0], toast: ease(t * 1.3), d: depth(mid), inside: rest.inside, done: e, id, c: mid };
}
/** Until it's toasted, a cube has the crust and the crumb of the slice it was cut from. */
function asSliced(c: Ctx, v: View, q: Cube, f: number, pts: Pt[], k: number) {
  const slice = Math.floor(q.id / (GRID * GRID)), gx = Math.floor(q.id / GRID) % GRID, gy = q.id % GRID;
  // Before the cubes part, nobody sees the sides the knife made.
  if (f > 1 && !q.crust[f] && q.done === 0) return;
  // Across the face, then up it. The back of the slice is listed the other way round.
  const [a, b, d, e] = (f === 1 ? [pts[0]!, pts[3]!, pts[2]!, pts[1]!] : pts) as [Pt, Pt, Pt, Pt];
  const at = ([x, y]: Pt): Pt => [mix(mix(a[0], b[0], x), mix(e[0], d[0], x), y), mix(mix(a[1], b[1], x), mix(e[1], d[1], x), y)];
  c.save();
  c.globalAlpha = Math.min(1, (0.7 - q.toast) * 2);
  if (q.crust[f]) {
    for (let i = 0; i < 2; i++) {
      const x = 0.12 + rnd(q.id * 23 + f * 5 + i) * 0.7, y = 0.15 + rnd(q.id * 29 + f * 3 + i) * 0.7, l = 0.05 + rnd(q.id + i * 3) * 0.08;
      poly(c, [[x - l, y], [x, y + l * 0.7], [x + l, y + l * 0.1], [x, y - l * 0.6]].map((z) => at(z as Pt)), CRUST[k === 2 ? 4 - i : 1 + k + i]!);
    }
  } else {
    const cut = f > 1, skin = cut ? skinOf((slice + f + gx) % PIECES, 1 + (gx % 2), 1 + (gy % 2)) : skinOf(f ? slice : slice + 1, gx, gy);
    const [crust, ...tones] = CUT[k]!;
    if (skin.edge) poly(c, pts, crust!);
    if (!cut) skin.layers.forEach((shape, i) => shape && poly(c, shape.map(at), tones[i]!, skin.edge ? 0 : 0.6));
    [skin.holes, q.toast < 0.2 && !cut ? skin.pits : []].forEach((list, i) => {
      if (!list.length) return;
      c.beginPath();
      for (const hole of list) {
        hole.forEach((z, j) => (j ? c.lineTo(...at(z)) : c.moveTo(...at(z))));
        c.closePath();
      }
      c.fillStyle = tones[4 + i]!;
      c.fill();
    });
    // The line the knife left.
    if (!cut && q.toast < 0.3) {
      c.beginPath();
      pts.forEach((z, i) => (i ? c.lineTo(...z) : c.moveTo(...z)));
      c.closePath();
      c.strokeStyle = "#a95a23";
      c.lineWidth = Math.max(0.6, v.k * 0.005);
      c.stroke();
    }
  }
  c.restore();
}
export function drawCube(c: Ctx, v: View, q: Cube) {
  BOX.forEach(([ix], f) => {
    const [A, B, C] = [q.at[ix[0]!]!, q.at[ix[1]!]!, q.at[ix[2]!]!];
    let n = crossed(sub(B, A), sub(C, A));
    const l = Math.hypot(...n); if (l < 1e-7) return;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (dot(n, sub(A, q.c)) < 0) n = [-n[0], -n[1], -n[2]];
    if (dot(n, EYE) <= 0.01) return;
    const li = dot(n, LIGHT), k = li > 0.6 ? 2 : li > 0.05 ? 1 : 0;
    const pts = ix.map((j) => project(v, q.at[j]!));
    // A torn edge is uneven, by the same amount on both of the sides that share it.
    const edge = !torn(q.id) ? pts : ix.flatMap((a, n): Pt[] => {
      const b = ix[(n + 1) % 4]!, key = q.id * 41 + Math.min(a, b) * 8 + Math.max(a, b);
      const dip = (t: number, k: number) => {
        const at = [0, 1, 2].map((d) => mix(mix(q.at[a]![d]!, q.at[b]![d]!, a < b ? t : 1 - t), q.c[d]!, (rnd(key + k) * 0.24 - 0.09) * q.toast)) as P3;
        return project(v, at);
      };
      const two = [dip(0.32, 0), dip(0.7, 5)];
      return [pts[n]!, ...(a < b ? two : two.reverse())];
    });
    const base = q.crust[f] ? hex(CRUST[li > 0.8 ? 4 : li > 0.52 ? 3 : li > 0.16 ? 2 : li > -0.12 || q.id % GRID === 0 ? 1 : 0]!, CRUSTY[k]!, q.toast) : hex(CREAMY[k]!, CRUMBY[k]!, q.toast);
    poly(c, edge, base, v.k * 0.022 * q.toast + 0.6);
    if (q.toast < 0.7) asSliced(c, v, q, f, pts, li > 0.55 ? 2 : k);
    if (q.toast > 0.2 && !q.crust[f]) {
      const m: Pt = [pts.reduce((a, b) => a + b[0], 0) / 4, pts.reduce((a, b) => a + b[1], 0) / 4];
      c.globalAlpha = q.toast;
      // The middle of each cut side is paler than its toasted edges.
      poly(c, pts.flatMap(([x, y], j): Pt[] => {
        const [X, Y] = pts[(j + 1) % 4]!, r = 0.6 + rnd(q.id * 9 + f * 4 + j) * 0.2, h = 0.66 + rnd(q.id * 5 + f * 3 + j) * 0.2;
        return [[mix(m[0], x, r), mix(m[1], y, r)], [mix(m[0], (x + X) / 2, h), mix(m[1], (y + Y) / 2, h)]];
      }), ["#cf9546", "#e8b562", "#f8da9c"][k]!, v.k * 0.03);
      // The crumb shows in the cut: a few holes, no two alike.
      c.beginPath();
      for (let h = 0; h < 9; h++) {
        const u = 0.18 + rnd(q.id * 17 + f * 5 + h) * 0.64, w = 0.18 + rnd(q.id * 19 + f * 7 + h * 3) * 0.64;
        const x = mix(mix(pts[0]![0], pts[1]![0], u), mix(pts[3]![0], pts[2]![0], u), w), y = mix(mix(pts[0]![1], pts[1]![1], u), mix(pts[3]![1], pts[2]![1], u), w);
        const r = v.k * (0.003 + rnd(q.id * 3 + h * 11 + f) ** 3 * 0.017);
        c.moveTo(x + r, y); c.ellipse(x, y, r * 1.25, r * 0.8, u * 6, 0, 7);
      }
      c.fillStyle = ["#b27431", "#cc9040", "#dfae60"][k]!; c.fill();
      c.globalAlpha = 1;
    }
  });
}
