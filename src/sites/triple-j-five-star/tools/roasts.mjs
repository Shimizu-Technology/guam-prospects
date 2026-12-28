import { BARK, BEEF, FACE, FAT, JUICE, RAW, RING } from "./inks.mjs";
import { ellipsoid, extrude, fbm, noise, smax, smoothstep } from "./math.mjs";
import { grid, outlineDistance, rounded } from "./photo.mjs";

const turnY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
/** A slab of muscle seen from above: full in the middle, falling away to a soft edge. */
const crown = (d, reach) => Math.sqrt(smoothstep(0, reach, -d) * 0.94 + 0.06);

/* --------------------------------------------------------------------- brisket
   A whole packer: a thin flat that tapers away at the left, and the point sloping up out of it at the right. */
const packer = grid(
  460,
  3.1,
  outlineDistance(
    rounded([[-2.36, -0.66], [-2.54, -0.16], [-2.46, 0.42], [-1.9, 0.78], [-0.8, 1.0], [0.3, 1.14], [1.1, 1.1], [1.66, 0.76], [1.88, 0.2], [1.78, -0.4], [1.34, -0.86], [0.5, -1.08], [-0.5, -1.08], [-1.4, -0.98], [-2.0, -0.86]]),
  ),
);
const hump = (x, z) => 0.1 + 0.16 * smoothstep(-2.5, -0.2, x) + 0.34 * smoothstep(-0.7, 1.1, x + 0.22 * z) - 0.1 * smoothstep(1.2, 1.9, x);
function packerShape([x, y, z]) {
  const d = packer(x + 0.03 * noise(x * 4, z * 4, 2), z + 0.05 * noise(x * 3, z * 3, 9));
  const fiber = 0.022 * noise(x * 3 + z * 1.2, (z - x * 0.32) * 22, 3) * smoothstep(-0.05, -0.2, d);
  const top = hump(x, z) * crown(d, 0.42) + 0.04 * fbm(x * 1.7, z * 1.7, 4, 2) + fiber - 0.045 * Math.exp(-(((x + 0.22 * z - 0.16 - 0.12 * noise(z * 2, 3)) / 0.09) ** 2)) * smoothstep(0, -0.3, d);
  const under = (0.13 + 0.27 * smoothstep(-2.4, 0.7, x)) * crown(d, 0.16);
  return smax(smax(d, y - top, 0.09), -y - under, 0.05) * 0.62;
}
/** The seam: a sheet of fat that starts across the top where the point begins, then dives under it to the far end. */
const seamAt = (x, z) => x + 0.22 * z - 0.1 - 0.1 * noise(z * 1.8, 3) - 0.03 * noise(z * 6, 7);
const seamHeight = (x, z) => 0.3 - 0.36 * smoothstep(-0.05, 1.45, seamAt(x, z)) + 0.03 * noise(x * 3, z * 3, 6);
/** What's left of the fat cap: along the back of the point, with a few ragged strips coming forward. */
const cap = (x, z) => 0.2 + 0.5 * smoothstep(-0.2, 1.3, x - 0.8 * z) + 0.34 * noise(x * 0.9 + 3, z * 1.5, 5) + 0.1 * noise(x * 2.4, z * 3.4, 2);
/** Raw and smoked lie at the same angle under the same camera, so one can be wiped into the other. */
const TURN = -0.4;
const packerView = {
  width: 1400,
  height: 720,
  camera: { eye: [0.05, 4.1, 7.8], target: [-0.24, 0.0, 0.16], zoom: 1.7 },
  near: 6,
  far: 11.5,
  step: 0.8,
  light: [-0.55, 0.85, 0.62],
  map: (p) => packerShape(turnY(p, TURN)),
};
const brisket = {
  ...packerView,
  inks: [RAW, FACE, FAT],
  surface(p, n) {
    const [x, y, z] = turnY(p, TURN);
    const d = packer(x, z);
    const side = n[1] < 0.42;
    const fat = (tone) => ({ mat: 2, phi: (z * 0.9 + x * 0.3) * 19 + 2.4 * fbm(x * 1.5, z * 1.5, 2, 3), tone: tone + 0.2 * fbm(x * 4, z * 4, 4, 2), gloss: 26, wet: 0.3 });
    // Underneath runs the other fat layer. From the side it shows as one ragged cream band.
    if (side && y < -0.02 - 0.2 * smoothstep(-2.2, 0.7, x) + 0.06 * noise(x * 1.7, 1, 3)) return { ...fat(1.6), phi: y * 30 + noise(x * 2, z * 2), wet: 0.4 };
    const point = seamAt(x, z) > 0;
    const lip = Math.abs(seamAt(x, z)) < 0.05 + 0.03 * noise(z * 2.6, 8, 1) && y > seamHeight(x, z) - 0.06;
    const seam = lip || (seamAt(x, z) > -0.05 && Math.abs(y - seamHeight(x, z)) < 0.034 + 0.02 * noise(x * 2.4, z * 2.4, 2));
    if (seam) return fat(1.3);
    if (!side && point && cap(x, z) > 0.5) return fat(1.06);
    if (!side && !point && z < -0.35 && fbm((x + z * 0.32) * 0.7 + 4, (z - x * 0.32) * 3.4, 6, 3) + 0.34 * smoothstep(-0.2, -0.9, z) + 0.1 * smoothstep(-0.9, 0, x) - 0.2 * smoothstep(0, 0.5, z) > 0.36) return fat(1.0);
    const across = !point ? z - x * 0.32 : z * 0.75 + x * 0.55;
    const along = !point ? x + z * 0.32 : x * 0.75 - z * 0.55;
    const strand = noise(along * 1.5, across * 15, 5) + 0.4 * noise(along * 3, across * 30, 8);
    return { mat: n[1] > 0.62 ? 1 : 0, hatch: 0, tone: point ? 0.78 : 0.9, add: (point ? 0.3 : 0.52) * strand - 0.04, gloss: 60, wet: 0.42 };
  },
};

/** The same brisket out of the smoker, sliced across the grain, with the slices shingled in front. */
const CUT = -0.2;
/** Each slice as the knife left it: where it lies, how far it leans and turns, how long, tall and thick it came out. */
const SLICES = [
  { x: -0.56, z: 0.08, tilt: 0.62, turn: 0.1, long: 0.94, tall: 1.12, thick: 0.034 },
  { x: -0.78, z: 0.13, tilt: 0.55, turn: 0.2, long: 0.96, tall: 1.1, thick: 0.036 },
  { x: -1.0, z: 0.17, tilt: 0.48, turn: 0.31, long: 0.97, tall: 1.12, thick: 0.032 },
  { x: -1.22, z: 0.23, tilt: 0.4, turn: 0.42, long: 0.95, tall: 1.08, thick: 0.036 },
  { x: -1.44, z: 0.29, tilt: 0.32, turn: 0.54, long: 0.96, tall: 1.12, thick: 0.034 },
  { x: -1.65, z: 0.38, tilt: 0.22, turn: 0.66, long: 0.93, tall: 1.08, thick: 0.036 },
  { x: -1.84, z: 0.48, tilt: 0.1, turn: 0.8, long: 0.93, tall: 1.12, thick: 0.034 },
];
const sliceAt = ([x, y, z], s) => {
  const [c, k] = [Math.cos(s.turn), Math.sin(s.turn)];
  const dx = (x - s.x) * c - (z - s.z) * k;
  const dz = (x - s.x) * k + (z - s.z) * c;
  const dy = y + 0.24;
  // Tender slices sag a little between their ends.
  const sag = 0.05 * dz * dz;
  return [(dx * Math.cos(s.tilt) + dy * Math.sin(s.tilt)) / s.tall, -dx * Math.sin(s.tilt) + dy * Math.cos(s.tilt) + sag, dz / s.long];
};
/** One slice seen face up: long, low, with a flat fat side and a rounder top, and no two outlines the same. */
const sliceEdge = ([x, , z], i) => Math.max(ellipsoid(z, x + 0.05 - 0.03 * Math.sin(z * 3 + i * 2), 0, 1.02, 0.34 + 0.03 * Math.sin(z * 2.6 + i * 1.7), 1) * 0.8, -x - 0.25 + 0.02 * Math.sin(z * 5 + i)) + 0.018 * noise(x * 6, z * 6, i * 3);
const slice = (q, i) => extrude(sliceEdge(q, i), Math.abs(q[1]) - SLICES[i].thick, 0.03) + 0.007 * noise(q[0] * 9, q[1] * 9, q[2] * 9);
/** Crumbs of bark that came away. */
const BITS = [
  [-0.36, -0.33, 1.2, 0.07, 0.04, 0.05, -0.3],
  [-0.12, -0.33, 1.3, 0.05, 0.035, 0.045, 0.8],
  [-2.3, -0.33, -0.3, 0.06, 0.04, 0.05, 0.2],
];
const bit = ([x, y, z], [bx, by, bz, a, b, c, turn]) => {
  const dx = (x - bx) * Math.cos(turn) + (z - bz) * Math.sin(turn);
  const dz = -(x - bx) * Math.sin(turn) + (z - bz) * Math.cos(turn);
  return ellipsoid(dx, y - by, dz, a, b, c) * 0.8 + 0.02 * noise(x * 14, y * 14, z * 14);
};
const bark = (a, b, c) => ({ mat: 0, phi: a * 30 + 2 * fbm(a * 2, b * 2, 6, 3), tone: 0.95 + 0.9 * fbm(a * 6, b * 6, c * 6, 3), gloss: 44, wet: 0.75 });
/** Brown beef inside, a rosy ring under the bark, melted fat between the muscles, and juice standing on the cut. */
function sliced(depth, across, up, seed) {
  if (depth > -0.03 - 0.012 * noise(across * 9, up * 9, seed)) return bark(across, up, seed);
  const melt = 0.06 * noise(across * 2.4, seed) + 0.03 * noise(across * 7, seed + 2);
  const line = up - (seed === 1 ? 0.06 : 0.02 + 0.03 * (seed % 3)) - melt - 0.05 * across;
  const seam = Math.abs(line) < 0.02 + 0.012 * noise(across * 5, seed) || (seed !== 1 && up < -0.215 + 0.03 * noise(across * 3, seed));
  if (seam) return { mat: 3, hatch: 0, tone: 0.62, add: 0.1 * noise(across * 10, up * 10, seed), gloss: 30, wet: 0.9 };
  // Wet light catches the fibers in short strokes along the slice.
  if (depth < -0.09 && fbm(across * 3.2, up * 15, seed + 5, 3) + 0.3 * noise(across * 1.3, up * 3, seed) > 0.4) return { mat: 4, hatch: 0, tone: 1, wet: 0 };
  const ring = depth > -0.052 - 0.018 * noise(across * 4, seed);
  return { mat: ring ? 2 : 1, hatch: 0, tone: 0.72, add: 0.3 * noise(across * 6, up * 26, seed) + 0.24 * fbm(across * 3, up * 5, seed + 9, 3), gloss: 30, wet: 0.7 };
}
const smokedShape = ([x, y, z]) => packerShape([x, y * 1.12, z]) * 0.92;
const brisketSmoked = {
  ...packerView,
  inks: [BARK, BEEF, RING, FAT, JUICE],
  map(p) {
    const q = turnY(p, TURN);
    return Math.min(smax(smokedShape(q), (CUT - q[0]) * 0.8, 0.03), ...SLICES.map((s, i) => slice(sliceAt(q, s), i) * 0.8), ...BITS.map((b) => bit(q, b)));
  },
  surface(p, n) {
    const q = turnY(p, TURN);
    const [x, y, z] = q;
    for (const [i, s] of SLICES.entries()) {
      const at = sliceAt(q, s);
      if (slice(at, i) > 0.008) continue;
      return at[1] > s.thick * 0.4 && n[1] > 0.3 ? sliced(sliceEdge(at, i), at[2], at[0], i + 3) : bark(at[2], at[0], i);
    }
    for (const b of BITS) if (bit(q, b) < 0.01) return bark(x, y, z);
    if (x < CUT + 0.05) return sliced(smokedShape(q) / 0.6, z, y - 0.05, 1);
    return bark(z - x * 0.32, x, y);
  },
};

export const ROASTS = { brisket, "brisket-smoked": brisketSmoked };
