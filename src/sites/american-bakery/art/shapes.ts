/** Shapes and lens for the plain drawing of the bread, the stand-in when the pictures aren't there. */
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export type MeshName = "slice" | "heel" | "heelFar" | "uncut" | "cube" | "grain" | "heap" | "board" | "ground" | "bun" | "longBun" | "seed" | "tile";

export interface Piece {
  mesh: MeshName;
  pos: Vec3;
  quat?: Quat;
  scale: Vec3;
  /** Position in the uncut loaf, so the crust runs on across the cuts. */
  home?: Vec3;
  seed?: number;
  /** For loaves, 0 white crumb to 1 the yellow of Texas Toast; for buns, 0 white to 1 wheat. */
  toast?: number;
  /** 0 white flour to 1 wheat. */
  wheat?: number;
  /** Croutons: which side kept its crust, 0 to 5, or none. */
  crust?: number;
  /** Index of this piece's own shadow, which it ignores. */
  self?: number;
}

export interface Shade {
  center: Vec3;
  half: Vec3;
  lean?: number;
  /** A ball; "heap" is one that loose crumbs don't take shade from. */
  round?: boolean | "heap";
  /** Shades the board but not cut bread, where a stray shadow only looks like a smudge. */
  boardOnly?: boolean;
}

export interface Scene {
  pieces: Piece[];
  shades: Shade[];
}

export interface Camera {
  target: Vec3;
  yaw: number;
  pitch: number;
  distance: number;
  /** Vertical field of view in radians. */
  fov: number;
  /** Where the target lands on screen, -1 to 1 from the center. */
  shift: [number, number];
}

export const quatZ = (a: number): Quat => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
export const quatMul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const quatY = (a: number): Quat => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Outline of a Pullman seen from the end: square, soft corners, sides drawn in a touch. */
export function loafProfile(steps = 10, top = 0.11, foot = 0.07): { z: number; y: number; nz: number; ny: number }[] {
  const out: { z: number; y: number; nz: number; ny: number }[] = [];
  const corners = [
    { cz: 0.5, cy: 1, r: top, from: 0 },
    { cz: -0.5, cy: 1, r: top, from: 90 },
    { cz: -0.5, cy: 0, r: foot, from: 180 },
    { cz: 0.5, cy: 0, r: foot, from: 270 },
  ];
  const waist = (y: number) => 1 - 0.028 * Math.sin(Math.PI * Math.min(1, Math.max(0, y)));
  const add = (z: number, y: number, nz: number, ny: number) => out.push({ z: z * waist(y), y: y + (y > 0.8 ? 0.008 * Math.cos(z * 6) : 0), nz, ny });
  for (const [k, c] of corners.entries()) {
    const oz = c.cz - Math.sign(c.cz) * c.r;
    const oy = c.cy === 1 ? 1 - c.r : c.r;
    for (let i = 0; i <= steps; i++) {
      const a = ((c.from + (90 * i) / steps) * Math.PI) / 180;
      add(oz + Math.cos(a) * c.r, oy + Math.sin(a) * c.r, Math.cos(a), Math.sin(a));
    }
    // Points along the straight run to the next corner.
    const n = corners[(k + 1) % 4];
    const last = out[out.length - 1];
    const a = ((c.from + 90) * Math.PI) / 180;
    const ez = k % 2 === 0 ? n!.cz - Math.sign(n!.cz) * n!.r : last!.z / waist(last!.y);
    const ey = k % 2 === 1 ? (n!.cy === 1 ? 1 - n!.r : n!.r) : c.cy;
    const sz = oz + Math.cos(a) * c.r;
    const sy = oy + Math.sin(a) * c.r;
    for (let i = 1; i < 8; i++) add(sz + ((ez - sz) * i) / 8, sy + ((ey - sy) * i) / 8, Math.cos(a), Math.sin(a));
  }
  return out;
}

export const HEEL = { length: 0.2, round: 0.1, dome: 0.03 };

/**
 * Their uncut Texas Toast: five pieces of dough proofed side by side in one pan, so the top rises in
 * five low domes with a crease between each. `x` runs 0 to 1 along it.
 */
export const UNCUT = { sections: 5, length: 3.6 };
export function uncutRows(columns: number, steps: number): Vec3[][] {
  const prof = loafProfile(steps, 0.17, 0.09);
  const { sections, length } = UNCUT;
  const end = 0.19;
  // Closer together at the ends and beside each crease, where the shape turns fastest.
  const marks: { x: number; inset: number }[] = [];
  for (let k = 0; k <= 8; k++) marks.push({ x: end * (1 - Math.cos(((k / 8) * Math.PI) / 2)), inset: end * (1 - Math.sin(((k / 8) * Math.PI) / 2)) });
  for (let k = 1; k < columns; k++) marks.push({ x: end + ((length - 2 * end) * k) / columns, inset: 0 });
  for (let k = 8; k >= 0; k--) marks.push({ x: length - marks[k]!.x, inset: marks[k]!.inset });
  const rows = marks.map(({ x, inset }) => {
    const at = (x / length) * sections;
    const s = Math.floor(Math.min(sections - 0.001, at));
    const t = (at - s) * 2 - 1;
    const joint = Math.round(at);
    const crease = joint > 0 && joint < sections ? Math.exp(-(((at - joint) / 0.075) ** 2)) : 0;
    const rise = 0.055 * (1 - t ** 4) + 0.018 * Math.sin(s * 2.3 + 1) - 0.055 * crease;
    return prof.map((p): Vec3 => {
      const [y, z] = [0.5 + (p.y - 0.5) * (1 - inset * 1.7), p.z * (1 - inset * 2)];
      const up = Math.max(0, (y - 0.62) / 0.38);
      const dome = 0.075 * (1 - Math.min(1, (z / 0.5) ** 2));
      const side = 1 + (0.012 * (1 - t ** 4) - 0.022 * crease) * Math.min(1, y * 3) + 0.02 * Math.sin(Math.PI * Math.min(1, y));
      return [x / length, y + up * up * (rise + dome * (1 - inset * 2)), z * side];
    });
  });
  // Close both ends over a slightly swollen face.
  const cap = (row: Vec3[], dir: number) => [0.72, 0.42, 0.14, 0].map((k) => row.map(([x, y, z]): Vec3 => [x + (dir * 0.035 * (1 - k * k)) / length, 0.52 + (y - 0.52) * k, z * k]));
  return [...cap(rows[0]!, -1).reverse(), ...rows, ...cap(rows[rows.length - 1]!, 1)];
}

/** Half of a bun's outline, as radius and height: heel, the cut, then the crown. */
export const BUN: [number, number][] = (() => {
  const out: [number, number][] = [[0, 0], [0.2, 0], [0.36, 0], [0.425, 0.006], [0.46, 0.02], [0.481, 0.042], [0.49, 0.066], [0.493, 0.09], [0.491, 0.106], [0.482, 0.114], [0.482, 0.119], [0.492, 0.128]];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * (Math.PI / 2);
    // A crown that stays full at the shoulder and levels off on top.
    out.push([0.5 * Math.pow(Math.cos(a), 0.86), 0.15 + 0.345 * Math.pow(Math.sin(a), 0.94)]);
  }
  out[out.length - 1]![0] = 0;
  return out;
})();

/** Crown height and slope at a distance from the middle, for a bun one unit across. */
export function crownAt(d: number): { y: number; slope: number } {
  for (let i = BUN.length - 1; i > 12; i--) {
    const [r0, y0] = BUN[i]!;
    const [r1, y1] = BUN[i - 1]!;
    if (d >= r0 && d <= r1) return { y: y0 + ((y1 - y0) * (d - r0)) / (r1 - r0), slope: (y0 - y1) / (r1 - r0) };
  }
  return { y: 0.15, slope: 4 };
}

/** A hot dog bun stands taller for its width and is cut higher up. */
export const longY = (y: number) => (y < 0.1165 ? y * 2.7 : 0.3146 + (y - 0.1165) * 1.28);

/** Where the heap of crumbs runs out, a little different in every direction. */
export const heapEdge = (a: number) => 1.2 * (1 + 0.08 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 3 + 2) + 0.035 * Math.sin(a * 7 + 1) + 0.022 * Math.sin(a * 13 + 4));

/** Height of the crumb heap at `u` of the way from its middle to its edge. */
export const heapHeight = (u: number) => 0.6 * Math.pow(Math.max(0, 1.09 - Math.sqrt(u * u + 0.02)), 1.12) - 0.05 * u;

function viewProjection(cam: Camera, aspect: number): { matrix: Float32Array; eye: Vec3 } {
  const eye: Vec3 = [
    cam.target[0] - Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.distance,
    cam.target[1] + Math.sin(cam.pitch) * cam.distance,
    cam.target[2] + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.distance,
  ];
  const f = norm(sub(cam.target, eye));
  const s = norm(cross(f, [0, 1, 0]));
  const u = cross(s, f);
  const k = 1 / Math.tan(cam.fov / 2);
  const [near, far] = [0.5, 80];
  const a = -(far + near) / (far - near);
  const b = (-2 * far * near) / (far - near);
  const tx = -dot(s, eye);
  const ty = -dot(u, eye);
  const tz = dot(f, eye);
  // Clip rows: x and y carry the lens shift, scaled by depth.
  const row = (kx: number, ku: number, kf: number, base: number) => [s[0] * kx + u[0] * ku + f[0] * kf, s[1] * kx + u[1] * ku + f[1] * kf, s[2] * kx + u[2] * ku + f[2] * kf, base];
  const depth = -tz;
  const r0 = row(k / aspect, 0, cam.shift[0], (k / aspect) * tx + cam.shift[0] * depth);
  const r1 = row(0, k, cam.shift[1], k * ty + cam.shift[1] * depth);
  const r2 = row(0, 0, -a, a * tz + b);
  const r3 = row(0, 0, 1, depth);
  const m = new Float32Array(16);
  [r0, r1, r2, r3].forEach((r, i) => r.forEach((v, j) => (m[j * 4 + i] = v)));
  return { matrix: m, eye };
}

/** Finds where points in the scene land on the canvas, 0 to 1 from the top left. */
export function projector(cam: Camera, aspect: number) {
  const { matrix: m, eye } = viewProjection(cam, aspect);
  const land = (p: Vec3) => {
    const clip = (i: number) => m[i]! * p[0] + m[4 + i]! * p[1] + m[8 + i]! * p[2] + m[12 + i]!;
    const depth = clip(3);
    return { x: 0.5 + clip(0) / depth / 2, y: 0.5 - clip(1) / depth / 2, depth };
  };
  return { land, eye };
}

export const LIGHT = norm([-0.62, 0.86, 0.36]);
