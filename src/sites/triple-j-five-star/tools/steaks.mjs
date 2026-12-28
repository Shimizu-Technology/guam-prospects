import { BONE, BROWNFAT, CRUST, FACE, FAT, PINK, RAW } from "./inks.mjs";
import { clamp, extrude, fbm, noise, smin, smoothstep } from "./math.mjs";
import { RIBEYE, steakFace, STRIP } from "./photo.mjs";

/** A steak lying flat: x runs right, -z runs up the face. A little loose, never machined. */
function slab(face, half) {
  return (x, y, z) => {
    const d = face.edge(x, -z);
    const lean = 1 - face.fat(x, -z);
    return extrude(d, Math.abs(y - 0.03 * Math.sin(x * 2 + 1)) - half - 0.016 * noise(x * 3, z * 3, 5) - 0.012 * lean, 0.085) + 0.006 * fbm(x * 8, y * 8, z * 8, 2);
  };
}

/** Raw, cut face up. */
function rawFace(face, { half = 0.17 } = {}) {
  return ([x, y, z]) => {
    const v = -z;
    const d = face.edge(x, v);
    const fat = face.fat(x, v) + 0.06 * noise(x * 26, v * 26, 3);
    if (y < half - 0.07 && d > -0.07) {
      const white = fat > 0.45 || fbm(x * 3, v * 3, y * 6 + 4, 2) > 0.16;
      return { mat: white ? 2 : 0, phi: y * 58 + noise(x * 3, v * 3), tone: 0.95, gloss: 24, wet: 0.45 };
    }
    if (fat > 0.5) return { mat: 2, phi: d * 30 + 1.2 * fbm(x * 3, v * 3, 7, 2), tone: 1.1, gloss: 24, wet: 0.3 };
    return {
      mat: 1,
      hatch: 0,
      tone: 0.86,
      add: 0.3 * fbm(x * 4, v * 9, 2, 3) - 0.14 * smoothstep(0.3, 0.5, fat),
      gloss: 40,
      wet: 0.7,
    };
  };
}

/** How close a point is to one set of grill bars. */
const bars = (at) => 1 - smoothstep(0.07, 0.13, Math.abs(at - Math.floor(at) - 0.5));

/** Seared: a dark crust in tones, a clear crosshatch from the grill, and a bright browned fat edge. */
function searedFace(face, { half = 0.17 } = {}) {
  return ([x, y, z]) => {
    const v = -z;
    const d = face.edge(x, v);
    const fat = face.fat(x, v);
    if (y < half - 0.07 && d > -0.07) {
      // The edge never touched the grill, so it still shows pink between the two crusts.
      const rim = fbm(x * 3, v * 3, y * 6 + 4, 2) > 0.2;
      const pink = !rim && Math.abs(y + 0.03) < half * 0.62 + 0.03 * noise(x * 5, v * 5, 2);
      return { mat: rim ? 2 : pink ? 1 : 0, hatch: 0, tone: pink ? 1.2 : 0.95, add: 0.12 * noise(x * 6, y * 20, v * 6), gloss: 20, wet: 0.5 };
    }
    const wobble = 0.05 * noise(x * 3, v * 3, 3);
    const mark = Math.max(bars((x * 0.8 + v * 0.6) * 2.3 + wobble), bars((x * 0.6 - v * 0.8) * 2.3 + wobble + 0.3));
    const crust = fbm(x * 6, v * 6, 3, 4);
    if (d > -0.1 - 0.05 * noise(x * 4, v * 4, 9) && fat > 0.35) return { mat: 2, hatch: 0, tone: 1, add: 0.3 * crust - 0.35 * mark, gloss: 26, wet: 0.7 };
    if (fat > 0.62) return { mat: 2, hatch: 0, tone: 0.62, add: 0.4 * crust - 0.5 * mark, gloss: 26, wet: 0.7 };
    return { mat: 0, hatch: 0, tone: 0.72, add: 0.42 * crust - 0.55 * mark, gloss: 18, wet: 1.1 - mark };
  };
}

/* -------------------------------------------------------------------- tomahawk */
const ribeyeFlat = await steakFace({ ...RIBEYE, scale: 800, turn: (u, v) => [640 - v, 850 - u] });
/** The rib runs inside the top edge of the steak, out through the lip, and away. */
const RIB = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const [a, b, c] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
  return [-0.3 * a + 1.1 * b + 3.12 * c, 0.6 * a + 0.36 * b + 1.2 * c];
});
function alongRib(x, v) {
  let best = Infinity;
  let where = 0;
  for (let i = 1; i < RIB.length; i += 1) {
    const [ax, ay] = RIB[i - 1];
    const ex = RIB[i][0] - ax;
    const ey = RIB[i][1] - ay;
    const t = clamp(((x - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey), 0, 1);
    const d = (x - ax - ex * t) ** 2 + (v - ay - ey * t) ** 2;
    if (d < best) {
      best = d;
      where = (i - 1 + t) / 40;
    }
  }
  return [Math.sqrt(best), where];
}
function rib([x, y, z]) {
  const [d, t] = alongRib(x, -z);
  const wide = 0.15 - 0.035 * smoothstep(0.35, 0.65, t) + 0.05 * smoothstep(0.84, 1, t);
  return (Math.hypot(d / wide, (y - 0.02) / 0.1) - 1) * 0.1 + 0.006 * noise(x * 5, y * 12, z * 5);
}
/** Meat and fat that hold the bone, thinning out to where it's been scraped clean. */
function lip([x, y, z]) {
  const [d, t] = alongRib(x, -z);
  const r = 0.25 - 0.13 * smoothstep(0.24, 0.52, t);
  return Math.max(Math.hypot(d, y * 1.35) - r - 0.03 * noise(x * 5, y * 5, z * 5), (t - 0.5 - 0.03 * noise(y * 9, z * 9, 2)) * 1.6);
}
const tomahawkSlab = slab(ribeyeFlat, 0.19);
const tomahawkMeat = (p) => smin(tomahawkSlab(...p), lip(p), 0.13);
function tomahawk(cooked) {
  const top = cooked ? searedFace(ribeyeFlat, { half: 0.19 }) : rawFace(ribeyeFlat, { half: 0.19 });
  return (p) => {
    const [x, y, z] = p;
    if (rib(p) < tomahawkMeat(p)) {
      const [d, t] = alongRib(x, -z);
      const end = smoothstep(0.985, 1, t);
      return { mat: 3, phi: d * 46 + 1.2 * fbm(x * 1.6, z * 3, 2, 2), tone: (cooked ? 0.84 : 1) + 0.2 * noise(x * 3, z * 10) - 0.5 * end, gloss: 22, wet: 0.5 };
    }
    if (lip(p) < tomahawkSlab(...p) + 0.02) {
      const white = fbm(x * 3.2, z * 3.2, y * 3 + 2, 3) > -0.06;
      return { mat: white ? 2 : cooked ? 0 : 1, phi: (Math.abs(alongRib(x, z * -1)[0]) + y * 0.4) * 44 + 0.6 * noise(x * 2, z * 2, 4), tone: cooked ? 0.7 : 1.05, gloss: 24, wet: 0.6 };
    }
    return top(p);
  };
}
const tomahawkView = {
  width: 1500,
  height: 918,
  tolerance: 1.25,
  smallest: 16,
  camera: { eye: [1.05, 8.6, 5.0], target: [1.08, 0, -0.2], zoom: 2.26 },
  near: 7.5,
  far: 11.8,
  light: [-0.65, 0.85, 0.42],
  map: (p) => Math.min(tomahawkMeat(p), rib(p)),
};

/* ------------------------------------------------------------------ strip loin */
/** Laid at the same slant as the three on the grill. */
const SLANT = -0.42;
const stripFlat = await steakFace({ ...STRIP, white: 165, scale: 310, turn: (u, v) => [405 + u * Math.cos(SLANT) + v * Math.sin(SLANT), 425 + u * Math.sin(SLANT) - v * Math.cos(SLANT)] });
const stripSlab = slab(stripFlat, 0.2);
const strip = {
  width: 1300,
  height: 880,
  tolerance: 1.7,
  smallest: 34,
  camera: { eye: [0, 7.2, 4.2], target: [0.02, 0, 0.03], zoom: 3.35 },
  near: 6,
  far: 10.5,
  light: [-0.65, 0.85, 0.42],
  inks: [RAW, FACE, FAT],
  map: (p) => stripSlab(...p),
  surface: rawFace(stripFlat, { half: 0.2 }),
};

export const STEAKS = {
  "strip-raw": strip,
  "tomahawk-raw": { ...tomahawkView, inks: [RAW, FACE, FAT, BONE], surface: tomahawk(false) },
  "tomahawk-seared": { ...tomahawkView, inks: [CRUST, PINK, BROWNFAT, BONE], surface: tomahawk(true) },
};
