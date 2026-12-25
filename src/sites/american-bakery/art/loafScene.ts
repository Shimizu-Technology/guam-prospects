import CROUTONS from "./croutons.json";
import { HEEL, heapGrit, quatMul, quatY, quatZ, seeded, type Quat, type Scene } from "./renderer";

/**
 * The long Pullman on its board. `at` runs from 0 to 4 along it: sliced, thick, whole, croutons,
 * crumbs. Whatever is under `at` comes apart; the rest stays closed as one loaf.
 */
const THIN = { count: 12, thick: 0.105 };
const THICK = { count: 5, thick: 0.215 };
/** The first loaf, from its last cut to its far end, then the uncut one. */
const BODY = { from: 3.2, to: 8.6 };
const WHOLE = { from: 10.4, to: 14 };
const PILE_X = 16.9;
const HEAP_X = 21;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far open each stretch of the loaf is. */
const openness = (at: number, k: number) => smooth(1 - Math.abs(at - k));

export interface Lean {
  /** Bottom right edge on the board. */
  x: number;
  angle: number;
}

/** Slices resting on each other, worked out from the loaf outwards so none of them float or cross. */
export function lay(right: number, count: number, thick: number, open: number, max: number, bend: number): Lean[] {
  const out: Lean[] = [];
  let prev: Lean = { x: right + thick, angle: 0 };
  for (let i = count - 1; i >= 0; i--) {
    const angle = open * max * Math.pow(1 - i / (count - 1), bend) + (i === count - 1 ? 0 : open * 0.012);
    const lx = prev.x - thick * Math.cos(prev.angle);
    const ly = thick * Math.sin(prev.angle);
    const y = Math.cos(angle);
    const x = lx + (y - ly) * Math.tan(prev.angle) - Math.sin(angle) + 0.003;
    prev = { x, angle };
    out[i] = prev;
  }
  return out;
}

let grit: Float32Array | undefined;
const heapCrumbs = () => (grit ??= heapGrit(HEAP_X, 25000));

const LOOSE = (() => {
  const r = seeded(99);
  return Array.from({ length: 120 }, () => {
    const size = 0.012 + 0.03 * Math.pow(r(), 3);
    return { u: r(), z: (r() - 0.5) * 2.4, size, seed: r(), turn: r() * 6 };
  });
})();

/** A length of loaf in one piece, with a baked end wherever `heels` says so. */
export function addLoaf(scene: Scene, from: number, to: number, seed: number, { z = 0, wheat = 0, near = false, far = false, warm = 0 } = {}) {
  const self = scene.shades.length;
  const [a, b] = [near ? from + HEEL.length : from, far ? to - HEEL.length : to];
  scene.pieces.push({ mesh: "slice", pos: [b, 0, z], scale: [b - a, 1, 1], home: [b, 0, 0], seed, wheat, toast: warm, self });
  if (near) scene.pieces.push({ mesh: "heel", pos: [a, 0, z], scale: [1, 1, 1], home: [a, 0, 0], seed, wheat, self });
  if (far) scene.pieces.push({ mesh: "heelFar", pos: [b, 0, z], scale: [1, 1, 1], home: [b, 0, 0], seed, wheat, self });
  // The baked ends turn under, so their shadow starts a little way in.
  const [s, e] = [near ? from + 0.075 : from, far ? to - 0.075 : to];
  scene.shades.push({ center: [(s + e) / 2, 0.48, z], half: [(e - s) / 2, 0.48, 0.455] });
}

/** The uncut Texas Toast, domed in five joined sections. */
export function addUncut(scene: Scene, from: number, to: number, boardOnly = false) {
  scene.pieces.push({ mesh: "uncut", pos: [from, 0, 0], scale: [to - from, 1, 1], home: [from, 0, 0], seed: 0.62, self: scene.shades.length });
  scene.shades.push({ center: [(from + to) / 2, 0.5, 0], half: [(to - from) / 2 - 0.07, 0.5, 0.46], boardOnly });
}

/** Drops the shadows of anything too far along the board to matter. */
function nearby({ pieces, shades, grit }: Scene, x: number): Scene {
  const index = new Map<number, number>();
  const kept = shades.filter((s, i) => {
    if (Math.abs(s.center[0] - x) - s.half[0] > 3.6) return false;
    index.set(i, index.size);
    return true;
  });
  return { grit, shades: kept, pieces: pieces.map((p) => (p.self === undefined ? p : { ...p, self: index.get(p.self) ?? -1 })) };
}

/** One slice, or an uncut length, standing or leaning on the board. */
export function addSlice(scene: Scene, l: Lean, thick: number, homeX: number, seed: number, more: { yaw?: number; z?: number; wheat?: number; warm?: number } = {}) {
  const { yaw = 0, z = 0, wheat = 0, warm = 0 } = more;
  const [c, s] = [Math.cos(l.angle), Math.sin(l.angle)];
  const quat: Quat = yaw ? quatMul(quatY(yaw), quatZ(-l.angle)) : quatZ(-l.angle);
  scene.pieces.push({ mesh: "slice", pos: [l.x, 0, z], quat, scale: [thick, 1, 1], home: [homeX, 0, 0], seed, wheat, toast: warm, self: scene.shades.length });
  scene.shades.push({ center: [l.x + (-thick / 2) * c + 0.48 * s, (thick / 2) * s + 0.48 * c, z], half: [thick / 2, 0.48, 0.455], lean: -l.angle });
}

/** The pile as it came to rest: each crouton's place, turn and size, worked out once with a physics engine. */
export function addCroutons(scene: Scene, x: number) {
  CROUTONS.forEach(([px, py, pz, qx, qy, qz, qw, w, h, d], n) => {
    const seed = (n * 0.618) % 1;
    scene.pieces.push({ mesh: "cube", pos: [x + px!, py!, pz!], quat: [qx!, qy!, qz!, qw!], scale: [w!, h!, d!], home: [n * 0.37, 0.5, 0], seed, crust: n % 5 < 2 ? n % 6 : -1, self: scene.shades.length });
    const r = Math.cbrt(w! * h! * d!) * 0.54;
    scene.shades.push({ center: [x + px!, py!, pz!], half: [r, r, r], round: true });
  });
}

export interface LoafView {
  scene: Scene;
  /** The middle of each stretch, for the camera. */
  centers: number[];
}

export function loafScene(at: number): LoafView {
  const scene: Scene = { pieces: [], shades: [] };
  const { pieces, shades } = scene;
  const open = [0, 1].map((k) => openness(at, k)) as [number, number];

  // The thick slices are Texas Toast, so their yellower crumb comes in as they open.
  const warm = open[1];
  addLoaf(scene, BODY.from, BODY.to, 0.37, { far: true, warm });

  // A stretch that hasn't been opened is still one piece, so it's drawn as one.
  const thickLength = THICK.count * THICK.thick;
  const thick = lay(BODY.from, THICK.count, THICK.thick, open[1], 0.92, 1.15);
  if (open[1]) thick.forEach((l, i) => addSlice(scene, l, THICK.thick, BODY.from - (THICK.count - 1 - i) * THICK.thick, 0.11 + i * 0.13, { warm }));
  else addLoaf(scene, BODY.from - thickLength, BODY.from, 0.11);

  const thinRight = thick[0]!.x - THICK.thick - open[1] * 1.6;
  const thinHome = BODY.from - thickLength;
  const thin = lay(thinRight, THIN.count, THIN.thick, open[0], 1.12, 1.05);
  if (open[0]) thin.forEach((l, i) => addSlice(scene, l, THIN.thick, thinHome - (THIN.count - 1 - i) * THIN.thick, 0.05 + i * 0.077, { yaw: open[0] * Math.sin(i * 2.4) * 0.018 }));
  else addLoaf(scene, thinRight - THIN.count * THIN.thick, thinRight, 0.05);

  addUncut(scene, WHOLE.from, WHOLE.to);
  addCroutons(scene, PILE_X);

  // The heap is out of sight until the far end comes into view.
  if (at > 1.4) {
    pieces.push({ mesh: "heap", pos: [HEAP_X, 0, 0], scale: [1, 1, 1], seed: 0.4, self: shades.length });
    scene.grit = heapCrumbs();
  }
  shades.push({ center: [HEAP_X, 0.0, 0], half: [1.05, 0.4, 0.86], round: "heap" });

  // Crumbs left by the knife, wherever the loaf is open.
  const spill = [thin[0]!.x, thick[0]!.x, BODY.from - 0.8, PILE_X - 0.6, PILE_X + 0.9];
  LOOSE.forEach(({ u, z, size, seed, turn }, i) => {
    const x = spill[i % 5]! + (u - 0.45) * 2.2;
    pieces.push({ mesh: "grain", pos: [x, size * 0.3, z], quat: quatY(turn), scale: [size * 1.4, size, size], seed });
  });

  pieces.push({ mesh: "board", pos: [12, -0.09, 0], scale: [64, 0.18, 2.9] });
  pieces.push({ mesh: "ground", pos: [12, -0.2, 0], scale: [64, 0.02, 9] });

  const near = Math.min(4, Math.max(0, at));
  const stops = [thin[0]!.x, thick[0]!.x, WHOLE.from, PILE_X, HEAP_X];
  const i = Math.min(3, Math.floor(near));
  const here = mix(stops[i]!, stops[i + 1]!, near - i);

  const mid = (a: Lean[], thickness: number) => (a[0]!.x - thickness + a[a.length - 1]!.x) / 2;
  return {
    scene: nearby(scene, here),
    centers: [mid(thin, THIN.thick), mid(thick, THICK.thick), WHOLE.from + 0.35, PILE_X, HEAP_X],
  };
}
