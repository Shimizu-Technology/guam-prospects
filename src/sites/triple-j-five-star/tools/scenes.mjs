import { FACE, FAT, RAW } from "./inks.mjs";
import { grindBump, grindSurface } from "./grind.mjs";
import { locoMoco, locoRaw } from "./loco-moco.mjs";
import { clamp, dot, ellipsoid, fbm, noise, norm, smax, smin, smoothstep } from "./math.mjs";
import { marbling } from "./photo.mjs";
import { ROASTS } from "./roasts.mjs";
import { STEAKS } from "./steaks.mjs";

/* ------------------------------------------------------------------ tenderloin */
const LOIN = [-1.95, 1.25];
const loinT = (x) => (clamp(x, LOIN[0], LOIN[1]) - LOIN[0]) / (LOIN[1] - LOIN[0]);
/** Thin flat tail, long even middle, heavy head. */
const loinRadius = (t) => 0.2 + 0.16 * smoothstep(0.0, 0.4, t) + 0.12 * smoothstep(0.5, 0.88, t) - 0.03 * smoothstep(0.9, 1, t);
const loinAxis = (x) => [0.06 * Math.sin(x * 1.3 + 0.6) - 0.05, 0.13 * Math.sin(x * 1.25 + 0.5)];
const LOIN_FACE = norm([0.66, 0.24, 0.72]);
function loinBody([x, y, z]) {
  const cx = clamp(x, LOIN[0], LOIN[1] + 0.5);
  const t = loinT(cx);
  const r = loinRadius(t);
  const [ay, az] = loinAxis(cx);
  const flat = 1.7 - 0.62 * smoothstep(0, 0.45, t);
  const main = Math.hypot(x - cx, (y - ay) * flat, (z - az) * (0.86 + 0.14 * smoothstep(0, 0.4, t))) - r;
  // The chain: a thin strap that runs down the near side and fades into the meat.
  const sx = clamp(x, -1.5, 1.3);
  const [by, bz] = loinAxis(sx);
  const sr = loinRadius(loinT(sx));
  const side = Math.hypot(x - sx, y - by + sr * 0.5, z - bz - sr * 0.78) - 0.05 - 0.09 * smoothstep(-1.5, 0.6, sx);
  const lobe = ellipsoid(x - 0.62, y + 0.02, z + 0.3, 0.72, 0.28, 0.3);
  const body = smin(smin(main, side, 0.06), lobe, 0.08);
  return body + 0.05 * noise(x * 1.5 + 4, z * 2.6, 2) * smoothstep(1, 0.2, t) + 0.03 * noise(x * 1.9, y * 5, z * 5) + 0.013 * noise(x * 3, y * 13, z * 13);
}
const loinCut = ([x, y, z]) => (x - 1.02) * LOIN_FACE[0] + y * LOIN_FACE[1] + z * LOIN_FACE[2];
/** One filet, cut from the head and leaning back against nothing in particular. */
const FILET = { at: [1.53, -0.14, 0.66], n: norm([0.36, 0.72, 0.6]), r: 0.37, half: 0.15 };
const FILET_U = norm([FILET.n[2], 0, -FILET.n[0]]);
const FILET_V = [FILET.n[1] * FILET_U[2] - FILET.n[2] * FILET_U[1], FILET.n[2] * FILET_U[0] - FILET.n[0] * FILET_U[2], FILET.n[0] * FILET_U[1] - FILET.n[1] * FILET_U[0]];
function filetSpace([x, y, z]) {
  const q = [x - FILET.at[0], y - FILET.at[1], z - FILET.at[2]];
  return [dot(q, FILET_U), dot(q, FILET_V), dot(q, FILET.n)];
}
/** Not a disk: the big round muscle, and the smaller one that rides along its side. */
const twoMuscles = (u, v, r) => smin(Math.hypot(u * 0.94 + 0.03, v * 1.05) - r, Math.hypot(u - r * 0.62, v + r * 0.66) - r * 0.4, 0.05) - 0.035 * noise(u * 3 + 1, v * 3, 2) - 0.012 * noise(u * 9, v * 9, 5);
const filetEdge = (u, v) => twoMuscles(u, v, FILET.r);
function filet(p) {
  const [u, v, w] = filetSpace(p);
  const d2 = filetEdge(u, v);
  const dy = Math.abs(w) - FILET.half;
  const q = 0.055;
  return Math.hypot(Math.max(d2 + q, 0), Math.max(dy + q, 0)) + Math.min(Math.max(d2 + q, dy + q), 0) - q;
}
const eye = await marbling({ file: "ribeye.jpg", middle: [575, 425], radius: 235, lean: 52, white: 200 });
/** A fresh face: fine flecks of fat from a real steak, fibers cut across, and a darker edge where it curves away. */
function grain(u, v, edge, seed, size) {
  const [c, s] = [Math.cos(seed), Math.sin(seed)];
  const [a, b] = [(u * c - v * s) / size, (u * s + v * c) / size];
  const rim = noise(Math.atan2(v, u) * 1.6 + seed, seed, 3);
  if (edge > -0.012 - 0.03 * smoothstep(-0.15, 0.5, rim) + 0.012 * noise(u * 14, v * 14, seed)) return { mat: rim > -0.15 ? 2 : 0, tone: 0.95, hatch: 0, wet: 0.3 };
  // The thin seam between the two muscles.
  const seam = Math.abs(Math.hypot(u * 0.94 + 0.03, v * 1.05) - size * 0.99) < 0.009 + 0.01 * noise(u * 8, v * 8, 4) && u > 0 && v < 0;
  const fleck = eye(a, b) * smoothstep(1.02, 0.86, Math.hypot(a, b));
  if (seam || fleck > 0.4) return { mat: 2, tone: 1, hatch: 0, gloss: 26, wet: 0.3 };
  const strand = noise(a * 26, b * 9, seed) + 0.6 * noise(a * 11, b * 24, seed + 4);
  const deep = smoothstep(-0.16, -0.02, edge);
  return { mat: 1, hatch: 0, tone: 0.8, add: 0.17 * strand + 0.3 * fbm(a * 1.6, b * 2.2, seed, 3) + 0.5 * fleck - 0.34 * deep + 0.16 * (v / size) + 0.05, gloss: 34, wet: 0.75 };
}

const tenderloin = {
  width: 1500,
  height: 640,
  camera: { eye: [0.5, 3.9, 7.4], target: [-0.03, -0.08, 0.12], zoom: 1.86 },
  near: 6.4,
  far: 10,
  light: [-0.25, 0.95, 0.75],
  inks: [RAW, FACE, FAT],
  map: (p) => Math.min(smax(loinBody(p), loinCut(p), 0.03), filet(p)),
  surface(p) {
    const [x, y, z] = p;
    const body = loinBody(p);
    if (filet(p) < smax(body, loinCut(p), 0.03)) {
      const [u, v, w] = filetSpace(p);
      if (Math.abs(w) > FILET.half - 0.045) return grain(u, v, filetEdge(u, v), 3, FILET.r);
      const fat = noise(u * 5, v * 5, w * 5) > 0.15;
      return { mat: fat ? 2 : 0, phi: w * 48 + noise(u * 4, v * 4), tone: 0.95, gloss: 30, wet: 0.5 };
    }
    if (loinCut(p) > -0.024) {
      const face = grain(z * 0.8 - (x - 1.02) * 0.6, y + 0.03, body, 0.6, 0.45);
      return { ...face, tone: face.tone * 1.25 };
    }
    const cx = clamp(x, LOIN[0], LOIN[1]);
    const [ay, az] = loinAxis(cx);
    const r = loinRadius(loinT(cx));
    const a = Math.atan2(y - ay, z - az) - 0.75;
    const silver = fbm(x * 0.95 + 5, a * 2.6, 3, 3) > 0.34 - 0.2 * smoothstep(0.3, 1.2, a);
    const streak = Math.abs(fbm(x * 1.4, a * 5, 8, 2)) < 0.018 && noise(x * 2, a * 3, 5) > -0.05;
    return {
      mat: silver || streak ? 2 : 0,
      phi: a * r * 47 + 1.7 * fbm(x * 1.7, a * 2, 6, 2),
      tone: silver ? 0.94 : 0.9 + 0.4 * noise(x * 2.4, a * 8, 1),
      gloss: 40,
      wet: 0.8,
    };
  },
};

/* --------------------------------------------------------------------- patties */
const PATTIES = [
  [-0.62, 0.0, 0.05, 0.98, 0.03],
  [0.72, 0.0, 0.42, 0.95, -0.02],
  [0.08, 0.38, -0.2, 0.96, 0.05],
];
function patty([x, y, z], [cx, cy, cz, r, tilt]) {
  const yy = y - cy - tilt * (x - cx) * 2;
  const d2 = Math.hypot(x - cx, z - cz) - r - 0.035 * noise(x * 2.4 + cx, z * 2.4, cy);
  const dy = Math.abs(yy) - 0.16;
  const q = 0.13;
  return Math.hypot(Math.max(d2 + q, 0), Math.max(dy + q, 0)) + Math.min(Math.max(d2 + q, dy + q), 0) - q;
}
const patties = {
  width: 1100,
  height: 644,
  tolerance: 2.1,
  smallest: 30,
  camera: { eye: [0, 5.6, 6.6], target: [0.05, 0.08, 0.05], zoom: 2.3 },
  near: 6,
  far: 11,
  step: 0.6,
  inks: [RAW, FACE, FAT],
  map: (p) => Math.min(...PATTIES.map((q) => patty(p, q))) + grindBump(...p),
  surface: grindSurface,
};

/** The thick, cut end faces left, so it's the end that shows first beside the gold line. */
const flip = ([x, y, z]) => [-x, y, z];
const loinView = {
  ...tenderloin,
  camera: { ...tenderloin.camera, eye: flip(tenderloin.camera.eye), target: flip(tenderloin.camera.target) },
  map: (p) => tenderloin.map(flip(p)),
  surface: (p) => tenderloin.surface(flip(p)),
};

export const SCENES = {
  tenderloin: loinView,
  patties,
  ...ROASTS,
  ...STEAKS,
  "loco-moco": locoMoco,
  "loco-raw": locoRaw,
};
