import { BARK, BONE, BRAISED, FACE, FAT, RAW, RING } from "./inks.mjs";
import { cells, ellipsoid, extrude, fbm, noise, smax, smoothstep } from "./math.mjs";
import { grid, outlineDistance, rounded } from "./photo.mjs";

const turnY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
/** A slab of muscle seen from above: full in the middle, falling away to a soft edge. */
const crown = (d, reach) => Math.sqrt(smoothstep(0, reach, -d) * 0.94 + 0.06);

/* --------------------------------------------------------------------- brisket
   A whole packer: the broad thin flat at the left, the thick rounded point at the right. */
const packer = grid(
  420,
  2.7,
  outlineDistance(
    rounded([[-2.3, -0.56], [-2.38, 0.1], [-2.16, 0.6], [-1.2, 0.84], [-0.1, 0.98], [0.7, 1.1], [1.36, 0.98], [1.76, 0.5], [1.8, -0.1], [1.52, -0.68], [0.9, -0.98], [0.1, -1.0], [-0.9, -0.92], [-1.8, -0.8]]),
  ),
);
const hump = (x, z) => 0.2 + 0.14 * smoothstep(-2.2, -0.2, x) + 0.54 * smoothstep(-0.35, 0.7, x + 0.22 * z) - 0.12 * smoothstep(1.2, 1.9, x);
function packerShape([x, y, z]) {
  const d = packer(x + 0.03 * noise(x * 4, z * 4, 2), z + 0.05 * noise(x * 3, z * 3, 9));
  const fiber = 0.01 * noise(x * 3 + z * 1.2, (z - x * 0.32) * 22, 3) * smoothstep(-0.05, -0.2, d);
  const top = hump(x, z) * crown(d, 0.42) + 0.04 * fbm(x * 1.7, z * 1.7, 4, 2) + fiber - 0.07 * Math.exp(-(((x + 0.22 * z - 0.16 - 0.12 * noise(z * 2, 3)) / 0.09) ** 2)) * smoothstep(0, -0.3, d);
  const under = 0.44 * crown(d, 0.16);
  return smax(smax(d, y - top, 0.09), -y - under, 0.05) * 0.62;
}
/** How much of the fat cap has been left on here. Heavy over the point, ragged, and gone on the flat. */
const cap = (x, y, z) => 0.66 * smoothstep(-0.1, 1.0, x - 0.5 * z) + 0.55 * smoothstep(0.1, -0.7, z + 0.1 * x) + 0.5 * fbm(x * 1.3 + 3, z * 2.1, 5 + y * 2.6, 3) + 0.24 * fbm(x * 4, z * 9, 2 + y * 5, 3) - 0.5 * smoothstep(0.35, -0.1, y);
const PACKER_TURN = 0.3;
const packerView = {
  width: 1400,
  height: 720,
  camera: { eye: [0.05, 4.1, 7.8], target: [-0.26, 0.02, 0.16], zoom: 1.76 },
  near: 6.4,
  far: 11.5,
  step: 0.8,
  light: [-0.55, 0.85, 0.62],
  map: (p) => packerShape(turnY(p, PACKER_TURN)),
};
const brisket = {
  ...packerView,
  inks: [RAW, FACE, FAT],
  surface(p, n) {
    const [x, y, z] = turnY(p, PACKER_TURN);
    const d = packer(x, z);
    const side = n[1] < 0.42;
    // Underneath runs the other fat layer. From the side it shows as one ragged cream band.
    if (side && y < -0.14 + 0.2 * fbm(x * 1.7, 1, 3, 3)) return { mat: 2, phi: y * 30 + noise(x * 2, z * 2), tone: 1.7, gloss: 20, wet: 0.4 };
    const fold = Math.abs(x + 0.22 * z - 0.12 - 0.16 * noise(z * 2, 3)) - 0.05 - 0.09 * noise(z * 3.4, 8, 1);
    const fat = Math.max(cap(x, y, z), fold < 0.04 * noise(z * 7, x * 5, 2) && d < -0.05 && !side ? 0.7 : 0);
    if (fat > 0.5) return { mat: 2, phi: (z * 0.9 + x * 0.3) * 19 + 2.4 * fbm(x * 1.5, z * 1.5, 2, 3), tone: 1.06 + 0.2 * fbm(x * 4, z * 4, 4, 2), gloss: 26, wet: 0.3 };
    const across = x < 0.2 ? z - x * 0.32 : z * 0.75 + x * 0.55;
    const along = x < 0.2 ? x + z * 0.32 : x * 0.75 - z * 0.55;
    const strand = noise(along * 2.2, across * 20, 5) + 0.5 * noise(along * 4, across * 40, 8);
    // Long streaks of fat between the fibers of the point, never rings.
    const vein = !side && d < -0.16 && x > 0.05 && Math.abs(fbm(along * 0.9, across * 6.5, 9, 3)) < 0.045 * smoothstep(-0.4, 0.2, noise(x * 2.2, z * 3, 21));
    return { mat: vein ? 2 : n[1] > 0.62 ? 1 : 0, solid: vein, phi: side ? y * 40 + 2 * noise(x * 2, z * 2) : across * 58 + 1.1 * fbm(x * 1.4, z * 1.4, 6, 2), tone: 0.8 + 0.3 * strand - 0.4 * smoothstep(0.36, 0.5, fat), gloss: 60, wet: 0.42 };
  },
};

/** The same brisket out of the smoker, sliced across the grain, with the slices shingled in front. */
const SMOKED_TURN = -0.62;
const CUT = -0.05;
const SLICES = [0, 1, 2, 3].map((i) => [-0.52 - i * 0.36, 0.06 * Math.sin(i * 2)]);
const TILT = 0.36;
const sliceAt = ([x, y, z], [cx, cz]) => {
  const dx = x - cx;
  const dy = y + 0.2;
  return [dx * Math.cos(TILT) + dy * Math.sin(TILT), -dx * Math.sin(TILT) + dy * Math.cos(TILT), z - cz];
};
/** One slice seen face up: long, low, with a flat fat side and a rounder top. */
const sliceEdge = ([x, , z]) => Math.max(ellipsoid(z, x + 0.05 - 0.02 * Math.sin(z * 4), 0, 0.98, 0.36 + 0.03 * Math.sin(z * 3), 1) * 0.8, -x - 0.25);
const slice = (q) => extrude(sliceEdge(q), Math.abs(q[1]) - 0.055, 0.03) + 0.006 * noise(q[0] * 9, q[1] * 9, q[2] * 9);
const bark = (a, b, c) => ({ mat: 0, phi: a * 30 + 2 * fbm(a * 2, b * 2, 6, 3), tone: 0.95 + 0.9 * fbm(a * 6, b * 6, c * 6, 3), gloss: 44, wet: 0.6 });
/** Brown beef inside, a rosy ring under the bark, and the line of fat between the muscles. */
function sliced(depth, across, up, seed) {
  if (depth > -0.03) return bark(across, up, seed);
  const seam = Math.abs(up - 0.06 - 0.05 * noise(across * 2.4, seed)) < 0.018 + 0.016 * noise(across * 6, seed);
  const ring = depth > -0.06 - 0.02 * noise(across * 5, seed);
  return { mat: seam ? 3 : ring ? 2 : 1, solid: seam, phi: (across * 0.9 + up * 0.44) * 48 + 1.2 * noise(across * 5, up * 5, seed), tone: 1.02 + 0.5 * noise(across * 16, up * 9, seed), gloss: 30, wet: 0.7 };
}
const smokedShape = ([x, y, z]) => packerShape([x, y * 1.12, z]) * 0.92;
const brisketSmoked = {
  ...packerView,
  height: 780,
  camera: { eye: [0.05, 5.0, 7.2], target: [-0.08, 0.04, 0.16], zoom: 1.68 },
  inks: [BARK, BRAISED, RING, FAT],
  map(p) {
    const q = turnY(p, SMOKED_TURN);
    return Math.min(smax(smokedShape(q), (CUT - q[0]) * 0.8, 0.03), ...SLICES.map((s) => slice(sliceAt(q, s)) * 0.9));
  },
  surface(p, n) {
    const q = turnY(p, SMOKED_TURN);
    const [x, y, z] = q;
    for (const [i, s] of SLICES.entries()) {
      const at = sliceAt(q, s);
      if (slice(at) > 0.008) continue;
      return at[1] > 0.02 && n[1] > 0.5 ? sliced(sliceEdge(at), at[2], at[0], i + 3) : bark(at[2], at[0], i);
    }
    if (x < CUT + 0.05) return sliced(smokedShape(q) / 0.6, z, y - 0.05, 1);
    return bark(z - x * 0.32, x, y);
  },
};

export const ROASTS = { brisket, "brisket-smoked": brisketSmoked };
