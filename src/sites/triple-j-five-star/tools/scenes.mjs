import { cells, clamp, dot, fbm, mix, noise, norm, smax, smin, smoothstep } from "./math.mjs";

const ellipsoid = (x, y, z, a, b, c) => (Math.hypot(x / a, y / b, z / c) - 1) * Math.min(a, b, c);

/** Dark, line and highlight for each surface. */
const RAW = ["#480a18", "#cf3a34", "#ffcfb8"];
const FACE = ["#64101c", "#e2523f", "#ffdcc6"];
const FAT = ["#a8755e", "#fbeccf", "#ffffff"];
const BONE = ["#6f5a45", "#f6e6c6", "#ffffff"];
const CRUST = ["#1c0c07", "#b4652c", "#ffcb78"];
const GOLDFAT = ["#6e3a12", "#f0ab45", "#fff0c4"];
/** Seared outside, pink inside; and the black bark and rose of smoked beef. */
const ROSE = ["#7d2519", "#e8906f", "#ffe6d6"];
const BARK = ["#130a08", "#5f3c2a", "#d79a63"];
const SMOKED = ["#5d2019", "#d98a76", "#ffe9de"];
const RICE = ["#8d8a93", "#fffaf0", "#ffffff"];
const PLATE = ["#24427a", "#c9d6ea", "#ffffff"];
const GRAVY = ["#260f06", "#8a4316", "#ffd79a"];
const YOLK = ["#c4690a", "#ffc62e", "#fff6cf"];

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
const FILET = { at: [1.62, -0.14, 0.62], n: norm([0.36, 0.72, 0.6]), r: 0.41, half: 0.15 };
const FILET_U = norm([FILET.n[2], 0, -FILET.n[0]]);
const FILET_V = [FILET.n[1] * FILET_U[2] - FILET.n[2] * FILET_U[1], FILET.n[2] * FILET_U[0] - FILET.n[0] * FILET_U[2], FILET.n[0] * FILET_U[1] - FILET.n[1] * FILET_U[0]];
function filetSpace([x, y, z]) {
  const q = [x - FILET.at[0], y - FILET.at[1], z - FILET.at[2]];
  return [dot(q, FILET_U), dot(q, FILET_V), dot(q, FILET.n)];
}
const filetEdge = (u, v) => Math.hypot(u * 0.92, v * 1.04) - FILET.r - 0.05 * noise(u * 3 + 1, v * 3, 2) - 0.015 * Math.sin(Math.atan2(v, u) * 3);
function filet(p) {
  const [u, v, w] = filetSpace(p);
  const d2 = filetEdge(u, v);
  const dy = Math.abs(w) - FILET.half;
  const q = 0.055;
  return Math.hypot(Math.max(d2 + q, 0), Math.max(dy + q, 0)) + Math.min(Math.max(d2 + q, dy + q), 0) - q;
}
function grain(u, v, edge, seed) {
  if (edge > -0.03 + 0.022 * noise(u * 9, v * 9, seed)) return { mat: 2, phi: edge * 60, tone: 0.98, wet: 0.3 };
  const web = Math.abs(fbm(u * 6 + seed, v * 6, 4, 3)) < 0.02 + 0.012 * noise(u * 9, v * 9, 1) && noise(u * 5, v * 5, seed) > -0.25;
  return { mat: web ? 2 : 1, solid: web, phi: (v * 0.86 + u * 0.4) * 44 + 1.7 * fbm(u * 4, v * 4, seed, 2), tone: 1.02 + 0.2 * noise(u * 6, v * 6, 3), gloss: 26, wet: 0.45 };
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
      if (Math.abs(w) > FILET.half - 0.045) return grain(u, v, filetEdge(u, v), 3);
      const fat = noise(u * 5, v * 5, w * 5) > 0.15;
      return { mat: fat ? 2 : 0, phi: w * 48 + noise(u * 4, v * 4), tone: 0.95, gloss: 30, wet: 0.5 };
    }
    if (loinCut(p) > -0.024) {
      const face = grain(z * 0.8 - x * 0.6, y, body, 7);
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

/* --------------------------------------------------------------------- brisket */
function slab([x, y, z]) {
  const thick = mix(0.46, 0.27, smoothstep(-1.4, 1.5, x));
  const wide = mix(0.95, 0.72, smoothstep(-0.6, 1.7, x)) + 0.07 * Math.sin(x * 2.1 + 1);
  const r = 0.16;
  const qx = Math.abs(x) - 1.6 + r - 0.06 * Math.sin(z * 3);
  const qy = Math.abs(y - 0.05 * Math.sin(x * 1.6)) - thick + r;
  const qz = Math.abs(z) - wide + r;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  return out + 0.045 * fbm(x * 1.9, y * 3, z * 1.9, 2) + 0.016 * noise(x * 6, y * 9, z * 6);
}
const turnY = ([x, y, z], c, s) => [x * c + z * s, y, -x * s + z * c];
const BC = Math.cos(0.42);
const BS = Math.sin(0.42);
const brisket = {
  width: 1400,
  height: 780,
  camera: { eye: [0, 4.3, 7.6], target: [0, -0.06, 0.05], zoom: 2.18 },
  near: 6,
  far: 12,
  inks: [RAW, FACE, FAT],
  map: (p) => slab(turnY(p, BC, BS)),
  surface(p) {
    const [x, y, z] = turnY(p, BC, BS);
    const thick = mix(0.46, 0.27, smoothstep(-1.4, 1.5, x));
    const top = y - 0.05 * Math.sin(x * 1.6) > thick * (0.46 + 0.5 * fbm(x * 1.9, z * 1.9, 3, 3));
    if (top) {
      const thin = fbm(x * 1.1 + 2, z * 5.5 + x, 9, 3) + 0.34 * smoothstep(0.1, 1.7, x);
      const bare = thin > 0.42;
      return {
        mat: bare ? 0 : 2,
        phi: (z * 0.93 + x * 0.36) * 27 + 2.2 * fbm(x * 1.6, z * 1.6, 2, 3),
        tone: bare ? 0.92 : 0.9 + 0.3 * fbm(x * 4, z * 4, 4, 2) - 0.45 * smoothstep(0.2, 0.42, thin),
        gloss: 26,
        wet: 0.5,
      };
    }
    const seam = Math.abs(y + 0.02 - 0.17 * (x + 0.5) - 0.05 * noise(x * 2.4, 1, 1)) < 0.022 + 0.014 * noise(x * 5, 3) && x < 1;
    const vein = Math.abs(fbm(x * 2.4, y * 9, z * 2.4, 2)) < 0.017 && noise(x * 3, y * 4, 7) > 0;
    return {
      mat: seam || vein ? 2 : 1,
      solid: vein,
      phi: y * 47 + 2.4 * fbm(x * 1.4, z * 1.4, y * 2, 3),
      tone: 1.1 + 0.3 * noise(x * 2, y * 12, z * 2),
      gloss: 30,
      wet: 0.6,
    };
  },
};

/* -------------------------------------------------------------------- tomahawk */
const circle = (u, v, a, b, r) => Math.hypot(u - a, v - b) - r;
function steakEdge(u, v) {
  let d = smin(circle(u, v, 0, 0, 0.8), circle(u, v, -0.5, 0.2, 0.6), 0.3);
  d = smin(d, circle(u, v, 0.32, -0.34, 0.6), 0.3);
  d = smin(d, circle(u, v, -0.72, -0.5, 0.34), 0.35);
  d = smin(d, circle(u, v, 0.5, 0.42, 0.4), 0.3);
  return d + 0.03 * noise(u * 2.6, v * 2.6, 1);
}
/** The rib: a gentle arc from inside the steak out to its cleaned end. */
function rib(x, y, z) {
  const t = clamp((x - 0.35) / 2.75, 0, 1);
  const bx = 0.35 + 2.75 * t;
  const bz = -0.5 - 0.95 * t + 0.34 * t * t;
  const wide = 0.155 - 0.03 * Math.sin(t * Math.PI) + 0.05 * smoothstep(0.9, 1, t);
  const across = Math.hypot(x - bx, z - bz);
  return Math.hypot(across / wide, (y - 0.02) / 0.1) * 0.1 - 0.1 + 0.008 * noise(x * 5, y * 12, z * 5);
}
function steak([x, y, z]) {
  const d2 = steakEdge(x, -z);
  const dy = Math.abs(y) - 0.17 - 0.02 * noise(x * 2, z * 2, 5);
  const r = 0.09;
  return Math.hypot(Math.max(d2 + r, 0), Math.max(dy + r, 0)) + Math.min(Math.max(d2 + r, dy + r), 0) - r + 0.008 * fbm(x * 7, y * 7, z * 7, 2);
}
const tomahawkShape = (p) => Math.min(steak(p), rib(p[0], p[1], p[2]) * 0.8);
function tomahawkSurface(cooked) {
  return (p) => {
    const [x, y, z] = p;
    const u = x;
    const v = -z;
    if (rib(x, y, z) * 0.8 < steak(p)) {
      const t = clamp((x - 0.35) / 2.75, 0, 1);
      const bz = -0.5 - 0.95 * t + 0.34 * t * t;
      return { mat: 3, phi: (z - bz) * 62 + 1.2 * fbm(x * 1.6, z * 3, 2, 2), tone: cooked ? 0.86 + 0.3 * noise(x * 3, z * 9) : 1.02 + 0.2 * noise(x * 3, z * 10), gloss: 22, wet: 0.5 };
    }
    const d2 = steakEdge(u, v);
    const thickRim = 0.085 + 0.05 * smoothstep(-0.2, 0.9, -u + v * 0.6) + 0.035 * fbm(u * 3, v * 3, 7, 2);
    const side = y < 0.1 && d2 > -0.07;
    if (side) {
      return { mat: 2, phi: y * 60, tone: 0.9, gloss: 20, wet: 0.4 };
    }
    const arc = Math.hypot(u - 0.16, v + 0.2);
    const seamAt = 0.66 + 0.035 * noise(u * 3, v * 3, 2);
    const reach = v + 0.4 * u + 0.34;
    const inCap = arc > seamAt && reach > 0;
    const seam = Math.abs(arc - seamAt) < (0.03 + 0.026 * noise(u * 4, v * 4, 3)) * smoothstep(-0.3, 0.25, reach);
    const kernel = circle(u, v, -0.5, -0.32, 0.09) + 0.05 * noise(u * 7, v * 7, 1) < 0;
    const rim = d2 > -thickRim;
    const web = Math.abs(fbm(u * 3.1 + 23, v * 3.6, 1, 4));
    const fine = Math.abs(fbm(u * 7 + 31, v * 9, 5, 3));
    const vein = (web < 0.018 + 0.012 * noise(u * 5, v * 5) || (fine < 0.016 && noise(u * 2.5, v * 2.5, 9) > 0 && !inCap)) && !rim;
    const swirl = inCap ? arc * 40 + 1.4 * fbm(u * 3, v * 3, 4, 2) : (u * 0.5 + v * 0.86) * 40 + 3.2 * fbm(u * 1.5, v * 1.5, 6, 3);
    if (!cooked) {
      if (rim || seam || kernel) return { mat: 2, phi: rim ? d2 * 46 : swirl, tone: 1.06, gloss: 24, wet: 0.4 };
      return { mat: vein ? 2 : 1, solid: vein, phi: swirl, tone: inCap ? mix(1, 0.72, smoothstep(0, 0.35, reach)) : 1.0 + 0.22 * noise(u * 4, v * 4, 2), gloss: 40, wet: 0.7 };
    }
    // Seared: two sets of grill bars, the seam and rim rendered to gold.
    const bar = (q) => smoothstep(0.075, 0.13, Math.abs((((q % 1) + 1) % 1) - 0.5));
    const wobble = 0.05 * noise(u * 4, v * 4, 3);
    const bars = Math.min(bar((u * 0.77 + v * 0.64) * 2.7 + wobble), bar((u * 0.77 - v * 0.64) * 2.7 + 0.3 + wobble));
    if (rim || seam) return { mat: 2, phi: rim ? d2 * 46 : swirl, tone: mix(0.35, 1, bars), gloss: 24, wet: 0.6 };
    return { mat: 0, phi: swirl, tone: mix(0.06, 1.0, bars) * (0.9 + 0.5 * fbm(u * 9, v * 9, 3, 2)), gloss: 18, wet: 0.75 };
  };
}
const tomahawkView = {
  width: 1700,
  height: 1040,
  camera: { eye: [1.0, 8.6, 4.6], target: [1.02, 0, -0.42], zoom: 2.22 },
  near: 8,
  far: 11.5,
  light: [-0.7, 0.8, 0.25],
  map: tomahawkShape,
};
const tomahawkRaw = { ...tomahawkView, inks: [RAW, FACE, FAT, BONE], surface: tomahawkSurface(false) };
const tomahawkSeared = { ...tomahawkView, inks: [CRUST, CRUST, GOLDFAT, BONE], surface: tomahawkSurface(true) };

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
const grind = (x, y, z) => 0.03 * fbm(x * 8, y * 8, z * 8, 2) - 0.016 * smoothstep(0.55, 0.1, cells(x * 7, y * 7, z * 7));
const patties = {
  width: 1100,
  height: 644,
  tolerance: 0.6,
  smallest: 7,
  camera: { eye: [0, 5.6, 6.6], target: [0.05, 0.08, 0.05], zoom: 2.3 },
  near: 6,
  far: 11,
  step: 0.6,
  inks: [RAW, FACE, FAT],
  map: (p) => Math.min(...PATTIES.map((q) => patty(p, q))) + grind(...p),
  surface([x, y, z], n) {
    const strand = fbm(x * 3.4, y * 3.4, z * 3.4, 3);
    const fleck = cells(x * 6.5 + 3 + noise(x * 9, z * 9), y * 7, z * 9 + noise(x * 9, z * 9, 4)) < 0.2 + 0.17 * noise(x * 4, y * 4, z * 4);
    return { mat: fleck ? 2 : n[1] > 0.45 ? 1 : 0, solid: false, phi: strand * 21 + (x * 0.4 + z * 0.9) * 9, tone: fleck ? 1.15 : 0.96 + 0.35 * fbm(x * 5, y * 5, z * 5, 2), gloss: 30, wet: 0.6 };
  },
};

/* ------------------------------------------------------------------- loco moco */
const PLATE_R = 1.95;
function plate([x, y, z]) {
  const r = Math.hypot(x, z);
  const lift = 0.2 * smoothstep(1.15, PLATE_R, r);
  const d2 = r - PLATE_R;
  const dy = Math.abs(y + 0.32 - lift) - 0.035;
  return (Math.hypot(Math.max(d2, 0), Math.max(dy, 0)) + Math.min(Math.max(d2, dy), 0) - 0.02) * 0.85;
}
function rice(x, y, z) {
  const d = ellipsoid(x + 0.55, y + 0.3, z + 0.12, 1.0, 0.78, 0.95);
  // Long grains, lying every which way.
  const a = noise(x * 2, y * 2, z * 2) * 3;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return d - 0.06 * smoothstep(0.62, 0.08, cells((x * c + z * s) * 4.2, y * 7.5, (-x * s + z * c) * 7.5));
}
function burger(x, y, z) {
  const c = 0.9;
  const s = 0.436;
  const px = x - 0.42;
  const py = y - 0.12;
  const u = px * c - py * s;
  const w = px * s + py * c;
  const d2 = Math.hypot(u, z - 0.12) - 0.86 - 0.03 * noise(u * 3, z * 3, 2);
  const dy = Math.abs(w) - 0.15;
  const q = 0.12;
  return Math.hypot(Math.max(d2 + q, 0), Math.max(dy + q, 0)) + Math.min(Math.max(d2 + q, dy + q), 0) - q + 0.02 * fbm(x * 8, y * 8, z * 8, 2);
}
function gravy(x, y, z) {
  const pool = ellipsoid(x - 0.35, y + 0.29, z - 0.42, 1.32 + 0.12 * noise(x * 1.7, z * 1.7, 4), 0.085, 0.98 + 0.12 * noise(x * 2, z * 2, 8));
  const over = Math.max(burger(x, y, z) - 0.045, -(0.06 + 0.24 * noise(x * 1.9 + 3, z * 1.9, 5) + 0.25 * (z - 0.1) + 0.12));
  return smin(pool, over, 0.09);
}
function eggWhite(x, y, z) {
  const cx = 0.3;
  const cz = 0.02;
  const r = Math.hypot(x - cx, z - cz);
  const a = Math.atan2(z - cz, x - cx);
  const reach = 0.74 + 0.09 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5) + 0.03 * Math.sin(a * 9);
  const base = 0.425 - 0.46 * (x - cx) - 0.1 * r * r - 0.16 * smoothstep(0.35, 0.8, r);
  const d2 = r - reach;
  const dy = Math.abs(y - base) - 0.05 - 0.035 * smoothstep(0.55, 0.2, r);
  const q = 0.045;
  return (Math.hypot(Math.max(d2 + q, 0), Math.max(dy + q, 0)) + Math.min(Math.max(d2 + q, dy + q), 0) - q + 0.012 * noise(x * 7, z * 7)) * 0.8;
}
const yolk = (x, y, z) => ellipsoid(x - 0.24, y - 0.47, z - 0.02, 0.31, 0.23, 0.31);
const locoMoco = {
  width: 1400,
  height: 1000,
  camera: { eye: [0, 6.2, 6.2], target: [0, -0.1, 0.1], zoom: 1.88 },
  near: 6,
  far: 11.5,
  step: 0.6,
  inks: [PLATE, RICE, CRUST, GRAVY, RICE, YOLK],
  map([x, y, z]) {
    return Math.min(plate([x, y, z]), rice(x, y, z), burger(x, y, z), gravy(x, y, z), eggWhite(x, y, z), yolk(x, y, z));
  },
  surface([x, y, z]) {
    const ds = [plate([x, y, z]), rice(x, y, z), burger(x, y, z), gravy(x, y, z), eggWhite(x, y, z), yolk(x, y, z)];
    const mat = ds.indexOf(Math.min(...ds));
    const r = Math.hypot(x, z);
    switch (mat) {
      case 0: return { mat, phi: r * 26, tone: r > PLATE_R - 0.1 ? 1.2 : 0.62, gloss: 60, wet: 0.5 };
      case 1: return { mat, phi: (x * 0.5 - z * 0.3 + y) * 24 + 1.5 * noise(x * 3, y * 3, z * 3), tone: 1.02, gloss: 12, wet: 0.1 };
      case 2: return { mat, phi: (y * 0.9 + x * 0.44) * 42 + 2 * fbm(x * 4, z * 4, 1, 2), tone: 0.95 + 0.4 * fbm(x * 8, y * 8, z * 8, 2), gloss: 16, wet: 0.5 };
      case 3: return { mat, phi: (z * 0.9 + x * 0.3) * 24 + 1.8 * fbm(x * 1.4, z * 1.4, 3, 2), tone: 0.86, gloss: 34, wet: 1.15 };
      case 4: {
        const e = Math.hypot(x - 0.3, z - 0.02);
        return { mat, phi: e * 24 + 0.8 * noise(x * 3, z * 3), tone: 1.02, gloss: 30, wet: 0.5 };
      }
      default: return { mat, phi: Math.hypot(x - 0.24, z - 0.02) * 34, tone: 1.12, gloss: 46, wet: 1.1 };
    }
  },
};

export const SCENES = {
  tenderloin,
  "tenderloin-seared": { ...tenderloin, inks: [CRUST, ROSE, GOLDFAT] },
  brisket,
  "brisket-smoked": { ...brisket, inks: [BARK, SMOKED, BARK] },
  "tomahawk-raw": tomahawkRaw,
  "tomahawk-seared": tomahawkSeared,
  patties,
  "loco-moco": locoMoco,
};
