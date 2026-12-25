import { CRUST, FACE, FAT, GRAVY, PLATE, RAW, RICE, RIM, WHITE, YOLK } from "./inks.mjs";
import { grindBump, grindSurface } from "./grind.mjs";
import { ellipsoid, extrude, fbm, hash, noise, smax, smin, smoothstep } from "./math.mjs";

/* A diner plate: a scoop of rice, a seared patty leaning on it, gravy poured over, an egg on top. */
const PLATE_R = 1.95;
function plate([x, y, z]) {
  const r = Math.hypot(x, z);
  const lift = 0.2 * smoothstep(1.2, PLATE_R, r);
  return (extrude(r - PLATE_R, Math.abs(y + 0.36 - lift) - 0.035, 0.03)) * 0.85;
}

/** One scoop of short grain rice: plump little grains, pressed together. */
const SCOOP = [-0.72, -0.34, -0.3];
const CELL = 0.094;
function rice(x, y, z) {
  const dome = ellipsoid(x - SCOOP[0], y - SCOOP[1], z - SCOOP[2], 0.92, 0.82, 0.86);
  if (dome > 0.1) return dome - 0.04;
  const xi = Math.floor(x / CELL);
  const yi = Math.floor(y / CELL);
  const zi = Math.floor(z / CELL);
  let best = 9;
  for (let k = -1; k <= 1; k += 1)
    for (let j = -1; j <= 1; j += 1)
      for (let i = -1; i <= 1; i += 1) {
        const [a, b, c] = [xi + i, yi + j, zi + k];
        const px = (a + 0.2 + 0.6 * hash(a, b, c)) * CELL;
        const py = (b + 0.2 + 0.6 * hash(a + 31, b, c)) * CELL;
        const pz = (c + 0.2 + 0.6 * hash(a, b + 17, c)) * CELL;
        if (ellipsoid(px - SCOOP[0], py - SCOOP[1], pz - SCOOP[2], 0.92, 0.82, 0.86) > 0.0) continue;
        const h = hash(a + 7, b + 5, c + 3) * Math.PI;
        const e = (hash(a + 2, b + 9, c + 11) - 0.5) * 1.1;
        const [dx, dy, dz] = [Math.cos(h) * Math.cos(e), Math.sin(e), Math.sin(h) * Math.cos(e)];
        // Along the grain, then across it: about twice as long as it is wide.
        const l = (x - px) * dx + (y - py) * dy + (z - pz) * dz;
        const w = Math.hypot(x - px - dx * l, y - py - dy * l, z - pz - dz * l);
        const d = (Math.hypot(l / 0.076, w / 0.043) - 1) * 0.043;
        if (d < best) best = d;
      }
  return Math.min(best, dome + 0.034);
}

/** Leans a point into the patty's own flat plane. */
function pattySpace(x, y, z) {
  const c = 0.966;
  const s = 0.259;
  const px = x - 0.45;
  const py = y - 0.02;
  return [px * c - py * s, px * s + py * c, z - 0.22];
}
function patty(x, y, z) {
  const [u, w, v] = pattySpace(x, y, z);
  const d2 = Math.hypot(u, v) - 0.95 - 0.035 * noise(u * 3, v * 3, 2) - 0.03 * noise(u * 8, v * 8, 4);
  return extrude(d2, Math.abs(w) - 0.13, 0.08) + 0.026 * fbm(x * 9, y * 9, z * 9, 2);
}
/** Gravy coats the patty like a sheet, slides off the front in two wide folds, and pools on the plate. */
function gravy(x, y, z) {
  const [u, w, v] = pattySpace(x, y, z);
  const a = Math.atan2(v, u);
  const fold = (at, wide) => Math.exp(-(((a - at) / wide) ** 2));
  const reach = 0.76 + 0.05 * Math.sin(a * 3 + 0.8) + 0.04 * Math.sin(a * 5 + 2) + 0.75 * fold(2.05, 0.36) + 0.5 * fold(0.42, 0.16);
  const coat = smax(extrude(Math.hypot(u, v) - 0.97, Math.abs(w) - 0.15, 0.11) - 0.045, Math.hypot(u, v) - reach, 0.05);
  const pool = ellipsoid(x - 0.42, y + 0.3, z - 0.5, 1.26 + 0.1 * noise(x * 1.7, z * 1.7, 4), 0.07, 1.0 + 0.1 * noise(x * 2, z * 2, 8));
  return smin(smax(coat, -w - 0.3, 0.04), pool, 0.12);
}
function eggWhite(x, y, z) {
  const [u, w, v] = pattySpace(x, y, z);
  const a = Math.atan2(v + 0.06, u);
  const r = Math.hypot(u, v + 0.06);
  const reach = 0.6 + 0.07 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 3 + 2.4) + 0.02 * Math.sin(a * 7);
  return extrude(r - reach, Math.abs(w - 0.21 + 0.05 * smoothstep(0.35, 0.65, r)) - 0.035 - 0.03 * smoothstep(0.5, 0.2, r), 0.034) * 0.85;
}
function yolk(x, y, z) {
  const [u, w, v] = pattySpace(x, y, z);
  return ellipsoid(u + 0.05, w - 0.27, v + 0.08, 0.24, 0.17, 0.24);
}
const parts = [(p) => plate(p), (p) => rice(...p), (p) => patty(...p), (p) => gravy(...p), (p) => eggWhite(...p), (p) => yolk(...p)];

const view = {
  width: 1400,
  height: 1000,
  camera: { eye: [0, 6.0, 6.3], target: [0, -0.12, 0.06], zoom: 1.88 },
  near: 6,
  far: 11.5,
  step: 0.7,
  light: [-0.6, 0.95, 0.35],
};
export const locoMoco = {
  ...view,
  inks: [PLATE, RICE, CRUST, GRAVY, WHITE, YOLK, RIM],
  map: (p) => Math.min(...parts.map((part) => part(p))),
  surface(p) {
    const [x, y, z] = p;
    const ds = parts.map((part) => part(p));
    const mat = ds.indexOf(Math.min(...ds));
    const r = Math.hypot(x, z);
    switch (mat) {
      case 0: {
        const band = r > PLATE_R - 0.15 && r < PLATE_R - 0.07;
        const line = Math.abs(r - (PLATE_R - 0.22)) < 0.014;
        return { mat: band || line ? 6 : mat, hatch: 0, tone: 1, gloss: 90, wet: 0 };
      }
      case 1: return { mat, hatch: 0, tone: 1, gloss: 12, wet: 0 };
      case 2: {
        const pit = fbm(x * 8, y * 8, z * 8, 3);
        return { mat, hatch: 0, tone: 1, add: -0.06 + 0.5 * pit, gloss: 16, wet: 0.7 };
      }
      case 3: return { mat, hatch: 0, tone: 1, gloss: 26, wet: 1.3 };
      case 4: return { mat, hatch: 0, tone: 1, gloss: 40, wet: 0 };
      default: return { mat, hatch: 0, tone: 1.1, gloss: 34, wet: 1.2 };
    }
  },
};

/**
 * The same view before it's cooked: raw patties, with the top one lying exactly where the
 * cooked one sits, so the gold line can turn one into the other.
 */
const UNDER = [[-0.86, -0.46, -0.42, 0.95]];
const rawPatty = (x, y, z, [cx, cy, cz, r]) => extrude(Math.hypot(x - cx, z - cz) - r - 0.035 * noise(x * 2.4 + cx, z * 2.4, cy), Math.abs(y - cy) - 0.15, 0.12);
export const locoRaw = {
  ...view,
  light: [0.5, 0.95, 0.1],
  tolerance: 1.7,
  smallest: 24,
  inks: [RAW, FACE, FAT],
  map: ([x, y, z]) => Math.min(patty(x, y, z) - 0.02, ...UNDER.map((q) => rawPatty(x, y, z, q))) + grindBump(x, y, z),
  surface: grindSurface,
};
