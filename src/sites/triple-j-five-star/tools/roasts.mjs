import { BARK, BEEF, FACE, FAT, JUICE, RAW, RING } from "./inks.mjs";
import { ellipsoid, extrude, fbm, noise, smax, smoothstep } from "./math.mjs";
import { grid, outlineDistance, rounded } from "./photo.mjs";

const turnY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
/** A slab of muscle seen from above: full in the middle, falling away to a soft edge. */
const crown = (d, reach) => Math.sqrt(smoothstep(0, reach, -d) * 0.94 + 0.06);

/* --------------------------------------------------------------------- brisket
   A whole packer: the broad thin flat at the left, the thick rounded point at the right. */
const packer = grid(
  460,
  3.1,
  outlineDistance(
    rounded([[-2.3, -0.78], [-2.46, -0.1], [-2.3, 0.66], [-1.3, 1.0], [-0.1, 1.1], [0.7, 1.12], [1.36, 0.94], [1.76, 0.46], [1.84, -0.1], [1.6, -0.7], [0.9, -1.06], [0.1, -1.12], [-0.9, -1.1], [-1.7, -1.02]]),
  ),
);
const hump = (x, z) => 0.24 + 0.1 * smoothstep(-2.2, -0.2, x) + 0.44 * smoothstep(-0.35, 0.7, x + 0.22 * z) - 0.12 * smoothstep(1.2, 1.9, x);
function packerShape([x, y, z]) {
  const d = packer(x + 0.03 * noise(x * 4, z * 4, 2), z + 0.05 * noise(x * 3, z * 3, 9));
  const fiber = 0.022 * noise(x * 3 + z * 1.2, (z - x * 0.32) * 22, 3) * smoothstep(-0.05, -0.2, d);
  const top = hump(x, z) * crown(d, 0.42) + 0.04 * fbm(x * 1.7, z * 1.7, 4, 2) + fiber - 0.07 * Math.exp(-(((x + 0.22 * z - 0.16 - 0.12 * noise(z * 2, 3)) / 0.09) ** 2)) * smoothstep(0, -0.3, d);
  const under = (0.3 + 0.14 * smoothstep(-0.6, 0.7, x)) * crown(d, 0.16);
  return smax(smax(d, y - top, 0.09), -y - under, 0.05) * 0.62;
}
/** The seam: a sheet of fat that starts across the top where the point begins, then dives under it to the far end. */
const seamAt = (x, z) => x + 0.22 * z - 0.1 - 0.1 * noise(z * 1.8, 3) - 0.03 * noise(z * 6, 7);
const seamHeight = (x, z) => 0.3 - 0.36 * smoothstep(-0.05, 1.45, seamAt(x, z)) + 0.03 * noise(x * 3, z * 3, 6);
/** What's left of the fat cap: along the back of the point, with a few ragged strips coming forward. */
const cap = (x, z) => 0.24 + 0.4 * smoothstep(-0.3, 0.8, x - 0.7 * z) + 0.42 * fbm(x * 0.8 + 3, z * 2.4, 5, 3) + 0.3 * fbm(x * 2.2, z * 8, 2, 3);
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
    if (side && y < -0.16 - 0.1 * smoothstep(-0.6, 0.7, x) + 0.12 * fbm(x * 1.7, 1, 3, 3)) return { ...fat(1.6), phi: y * 30 + noise(x * 2, z * 2), wet: 0.4 };
    const point = seamAt(x, z) > 0;
    const lip = Math.abs(seamAt(x, z)) < 0.045 + 0.05 * noise(z * 4, 8, 1) && y > seamHeight(x, z) - 0.06;
    const seam = lip || (seamAt(x, z) > -0.05 && Math.abs(y - seamHeight(x, z)) < 0.03 + 0.035 * noise(x * 4, z * 4, 2));
    if (seam) return fat(1.3);
    if (!side && point && cap(x, z) > 0.5) return fat(1.06);
    if (!side && !point && z < -0.35 && fbm((x + z * 0.32) * 0.7 + 4, (z - x * 0.32) * 3.4, 6, 3) + 0.34 * smoothstep(-0.2, -0.9, z) + 0.1 * smoothstep(-0.9, 0, x) - 0.2 * smoothstep(0, 0.5, z) > 0.36) return fat(1.0);
    const across = !point ? z - x * 0.32 : z * 0.75 + x * 0.55;
    const along = !point ? x + z * 0.32 : x * 0.75 - z * 0.55;
    const strand = noise(along * 1.5, across * 15, 5) + 0.4 * noise(along * 3, across * 30, 8);
    // Long streaks of fat between the fibers of the point, never rings.
    const vein = point && d < -0.02 && Math.abs(fbm(along * 1.1, (across + (side ? y : 0)) * 6, 9, 3)) < 0.05 * smoothstep(-0.5, 0.2, noise(x * 2.2, z * 3, 21));
    return { mat: vein ? 2 : n[1] > 0.62 ? 1 : 0, hatch: 0, tone: point ? 0.78 : 0.9, add: (point ? 0.3 : 0.52) * strand - 0.04, gloss: 60, wet: 0.42 };
  },
};

/** The same brisket out of the smoker, sliced across the grain, with the slices shingled in front. */
const CUT = -0.2;
/** Each slice as the knife left it: where it lies, how far it leans and turns, how long, tall and thick it came out. */
const SLICES = [
  { x: -0.52, z: 0.02, tilt: 0.5, turn: 0.03, long: 1.02, tall: 1.05, thick: 0.05 },
  { x: -0.79, z: 0.05, tilt: 0.45, turn: -0.04, long: 1.0, tall: 1.0, thick: 0.065 },
  { x: -1.03, z: -0.04, tilt: 0.42, turn: 0.06, long: 1.03, tall: 0.96, thick: 0.045 },
  { x: -1.33, z: 0.07, tilt: 0.34, turn: -0.07, long: 0.95, tall: 1.02, thick: 0.07 },
  { x: -1.62, z: -0.02, tilt: 0.28, turn: 0.09, long: 0.99, tall: 0.95, thick: 0.05 },
  { x: -2.1, z: 0.1, tilt: 0.1, turn: -0.16, long: 0.93, tall: 1.0, thick: 0.06 },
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
/** Bits that came away: a torn end still trailing off the last slice, and crumbs of bark. */
const BITS = [
  [-1.36, -0.3, 1.13, 0.17, 0.06, 0.085, 0.4],
  [-1.08, -0.33, 1.12, 0.07, 0.04, 0.05, -0.3],
  [-0.62, -0.33, 1.13, 0.05, 0.035, 0.045, 0.8],
  [-2.58, -0.33, 0.62, 0.06, 0.04, 0.05, 0.2],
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
  const line = seed === 1 ? up - 0.06 - melt : up + 0.04 * (seed % 3) - 0.04 - melt;
  const seam = (Math.abs(line) < 0.016 + 0.014 * noise(across * 6, seed) && noise(across * 1.7, seed * 2) > (seed === 1 ? -1 : -0.1)) || (seed !== 1 && up < -0.2 + 0.03 * noise(across * 3, seed));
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
    for (const [i, b] of BITS.entries()) if (bit(q, b) < 0.01) return i === 0 && n[1] > 0.5 ? { mat: 1, hatch: 0, tone: 0.8, add: 0.3 * noise(x * 14, z * 14, 2), wet: 0.6 } : bark(x, y, z);
    if (x < CUT + 0.05) return sliced(smokedShape(q) / 0.6, z, y - 0.05, 1);
    return bark(z - x * 0.32, x, y);
  },
};

export const ROASTS = { brisket, "brisket-smoked": brisketSmoked };
