import CROUTONS from "./croutons.json";
import { heapHeight, quatMul, quatY, quatZ, seeded, type Piece, type Quat, type Scene, type Shade, type Vec3 } from "./renderer";

/**
 * The long Pullman on its board. `at` runs from 0 to 4 along it: sliced, thick, whole, croutons,
 * crumbs. Whatever is under `at` comes apart; the rest stays closed as one loaf.
 */
const THIN = { count: 12, thick: 0.105 };
const THICK = { count: 5, thick: 0.215 };
const WHOLE = { from: 3.2, to: 6.6 };
const PILE_X = 8.35;
const HEAP_X = 12.2;
const DICE = 0.25;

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
    const x = lx + (y - ly) * Math.tan(prev.angle) - Math.sin(angle) - 0.0015;
    prev = { x, angle };
    out[i] = prev;
  }
  return out;
}

const GRAINS = (() => {
  const r = seeded(4242);
  const heap: Piece[] = [];
  for (let i = 0; i < 5600; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.6) * (i % 9 === 0 ? 1.75 : 1.36);
    const size = 0.016 + 0.034 * Math.pow(r(), 3);
    heap.push({
      mesh: "grain",
      pos: [HEAP_X + Math.cos(a) * d * 1.12, heapHeight(d) + size * 0.25, Math.sin(a) * d * 0.92],
      quat: quatMul(quatY(r() * 6), quatZ(r() * 6)),
      scale: [size * (0.8 + r() * 0.9), size * (0.6 + r() * 0.5), size * (0.8 + r() * 0.5)],
      seed: r(),
    });
  }
  return heap;
})();

const LOOSE = (() => {
  const r = seeded(99);
  return Array.from({ length: 120 }, () => {
    const size = 0.012 + 0.03 * Math.pow(r(), 3);
    return { u: r(), z: (r() - 0.5) * 2.4, size, seed: r(), turn: r() * 6 };
  });
})();

/** Drops the shadows of anything too far along the board to matter. */
function nearby({ pieces, shades }: Scene, x: number): Scene {
  const index = new Map<number, number>();
  const kept = shades.filter((s, i) => {
    if (Math.abs(s.center[0] - x) - s.half[0] > 3.6) return false;
    index.set(i, index.size);
    return true;
  });
  return { shades: kept, pieces: pieces.map((p) => (p.self === undefined ? p : { ...p, self: index.get(p.self) ?? -1 })) };
}

/** One slice, or an uncut length, standing or leaning on the board. */
export function addSlice(scene: Scene, l: Lean, thick: number, homeX: number, seed: number, more: { yaw?: number; z?: number; wheat?: number } = {}) {
  const { yaw = 0, z = 0, wheat = 0 } = more;
  const [c, s] = [Math.cos(l.angle), Math.sin(l.angle)];
  const quat: Quat = yaw ? quatMul(quatY(yaw), quatZ(-l.angle)) : quatZ(-l.angle);
  scene.pieces.push({ mesh: "slice", pos: [l.x, 0, z], quat, scale: [thick, 1, 1], home: [homeX, 0, 0], seed, wheat, self: scene.shades.length });
  scene.shades.push({ center: [l.x + (-thick / 2) * c + 0.5 * s, (thick / 2) * s + 0.5 * c, z], half: [thick / 2, 0.5, 0.485], lean: -l.angle });
}

export interface LoafView {
  scene: Scene;
  /** The middle of each stretch, for the camera. */
  centers: number[];
}

export function loafScene(at: number): LoafView {
  const pieces: Piece[] = [];
  const shades: Shade[] = [];
  const open = [0, 1, 2, 3, 4].map((k) => openness(at, k));

  const prism = (l: Lean, thick: number, homeX: number, seed: number, yaw = 0) => addSlice({ pieces, shades }, l, thick, homeX, seed, { yaw });

  prism({ x: WHOLE.to, angle: 0 }, WHOLE.to - WHOLE.from, WHOLE.to, 0.37);

  const thickRight = WHOLE.from - open[2]! * 1.55;
  const thick = lay(thickRight, THICK.count, THICK.thick, open[1]!, 0.92, 1.15);
  thick.forEach((l, i) => prism(l, THICK.thick, WHOLE.from - (THICK.count - 1 - i) * THICK.thick, 0.11 + i * 0.13));

  const thinRight = thick[0]!.x - THICK.thick - open[1]! * 1.6;
  const thin = lay(thinRight, THIN.count, THIN.thick, open[0]!, 1.12, 1.05);
  const thinHome = WHOLE.from - THICK.count * THICK.thick;
  thin.forEach((l, i) => prism(l, THIN.thick, thinHome - (THIN.count - 1 - i) * THIN.thick, 0.05 + i * 0.077, open[0]! * Math.sin(i * 2.4) * 0.018));

  const loose = open[3]! > 0;
  if (!loose) shades.push({ center: [WHOLE.to + 0.5, 0.5, 0], half: [0.5, 0.5, 0.485] });
  // The diced end: a tight block until it's reached, then a pile.
  CROUTONS.forEach(([x, y, z, qx, qy, qz, qw], n) => {
    const [i, j, k] = [Math.floor(n / 16), Math.floor(n / 4) % 4, n % 4];
    const home: Vec3 = [WHOLE.to + (i + 0.5) * DICE, (j + 0.5) * DICE, (k - 1.5) * DICE];
    const t = clamp(open[3]! * 1.35 - (3 - i) * 0.09 - (3 - j) * 0.03);
    const e = smooth(t);
    const hop = Math.sin(Math.PI * e) * 0.35;
    const pos: Vec3 = [mix(home[0], PILE_X + x!, e), mix(home[1], y!, e) + hop, mix(home[2], clamp(z!, -1.1, 1.1), e)];
    const q: Quat = [qx! * e, qy! * e, qz! * e, mix(1, qw!, e)];
    const l = Math.hypot(...q) || 1;
    const size = DICE * (1 - 0.06 * e);
    pieces.push({ mesh: "cube", pos, quat: q.map((v) => v / l) as Quat, scale: [size, size, size], home, seed: (n * 0.618) % 1, toast: e, self: loose ? shades.length : shades.length - 1 });
    const h = mix(DICE / 2, DICE * 0.46, e);
    if (loose) shades.push({ center: pos, half: [h, h, h] });
  });

  // The heap is out of sight until the far end comes into view.
  if (at > 1.4) pieces.push({ mesh: "heap", pos: [HEAP_X, 0, 0], scale: [1, 1, 1], seed: 0.4, self: shades.length }, ...GRAINS);
  shades.push({ center: [HEAP_X, 0.02, 0], half: [0.95, 0.5, 0.78], round: true });

  // Crumbs left by the knife, wherever the loaf is open.
  const spill = [thin[0]!.x, thick[0]!.x, WHOLE.from - 0.8, WHOLE.to + 1.2, HEAP_X - 1.6];
  LOOSE.forEach(({ u, z, size, seed, turn }, i) => {
    const x = spill[i % 5]! + (u - 0.45) * 2.2;
    pieces.push({ mesh: "grain", pos: [x, size * 0.3, z], quat: quatY(turn), scale: [size * 1.4, size, size], seed });
  });

  pieces.push({ mesh: "board", pos: [8, -0.09, 0], scale: [52, 0.18, 2.9] });
  pieces.push({ mesh: "ground", pos: [8, -0.2, 0], scale: [52, 0.02, 9] });

  const near = Math.min(4, Math.max(0, at));
  const stops = [thin[0]!.x, thick[0]!.x, WHOLE.from, PILE_X, HEAP_X];
  const i = Math.min(3, Math.floor(near));
  const here = mix(stops[i]!, stops[i + 1]!, near - i);

  const mid = (a: Lean[], thickness: number) => (a[0]!.x - thickness + a[a.length - 1]!.x) / 2;
  return {
    scene: nearby({ pieces, shades }, here),
    centers: [mid(thin, THIN.thick), mid(thick, THICK.thick), WHOLE.from + 0.35, PILE_X + 0.1, HEAP_X],
  };
}
