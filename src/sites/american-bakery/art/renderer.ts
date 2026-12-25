import { FRAG, KIND, VERT } from "./shaders";

/**
 * A small WebGL2 renderer for the drawn bread. It draws only when asked, so a page that isn't
 * being touched costs nothing.
 */
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export type MeshName = "slice" | "heel" | "heelFar" | "uncut" | "cube" | "grain" | "grit" | "heap" | "board" | "ground" | "bun" | "longBun" | "seed" | "tile";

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
  /** The loose crumbs of the heap: thousands of them, so they go to the graphics card once. */
  grit?: Float32Array;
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

interface MeshData {
  data: Float32Array;
  index: Uint32Array;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

class Builder {
  v: number[] = [];
  i: number[] = [];
  vertex(p: Vec3, n: Vec3, kind: number) {
    this.v.push(...p, ...n, kind);
    return this.v.length / 7 - 1;
  }
  quad(a: number, b: number, c: number, d: number) {
    this.i.push(a, b, c, a, c, d);
  }
  done(): MeshData {
    return { data: new Float32Array(this.v), index: new Uint32Array(this.i) };
  }
}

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

function sliceMesh(): MeshData {
  const b = new Builder();
  const prof = loafProfile();
  const n = prof.length;
  for (const side of [-1, 0] as const) {
    const nx = side === -1 ? -1 : 1;
    const mid = b.vertex([side, 0.5, 0], [nx, 0, 0], KIND.crumb);
    const ring = prof.map((p) => b.vertex([side, p.y, p.z], [nx, 0, 0], KIND.crumb));
    for (let i = 0; i < n; i++) b.i.push(mid, ring[i]!, ring[(i + 1) % n]!);
  }
  const l = prof.map((p) => b.vertex([-1, p.y, p.z], [0, p.ny, p.nz], KIND.crust));
  const r = prof.map((p) => b.vertex([0, p.y, p.z], [0, p.ny, p.nz], KIND.crust));
  for (let i = 0; i < n; i++) b.quad(l[i]!, r[i]!, r[(i + 1) % n]!, l[(i + 1) % n]!);
  return b.done();
}

function boxMesh(kind: number, cells: number): MeshData {
  const b = new Builder();
  const axes: [Vec3, Vec3, Vec3][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  for (const [n, u, v] of axes) {
    const grid: number[][] = [];
    for (let i = 0; i <= cells; i++) {
      grid.push([]);
      for (let j = 0; j <= cells; j++) {
        const s = i / cells - 0.5;
        const t = j / cells - 0.5;
        grid[i]!.push(b.vertex([n[0] / 2 + u[0] * s + v[0] * t, n[1] / 2 + u[1] * s + v[1] * t, n[2] / 2 + u[2] * s + v[2] * t], n, kind));
      }
    }
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) b.quad(grid[i]![j]!, grid[i + 1]![j]!, grid[i + 1]![j + 1]!, grid[i]![j + 1]!);
  }
  return b.done();
}

export const HEEL = { length: 0.2, round: 0.1, dome: 0.03 };

/** The baked end of a loaf: crust turning over a soft edge onto a slightly domed face. */
function heelMesh(dir: 1 | -1): MeshData {
  const b = new Builder();
  const prof = loafProfile();
  const { length, round, dome } = HEEL;
  const rows: number[][] = [prof.map((p) => b.vertex([0, p.y, p.z], [0, p.ny, p.nz], KIND.crust))];
  for (let k = 0; k <= 9; k++) {
    const a = ((k / 9) * Math.PI) / 2;
    const inset = round * (1 - Math.cos(a));
    const x = length - dome - round + round * Math.sin(a);
    rows.push(prof.map((p) => b.vertex([dir * x, p.y - p.ny * inset, p.z - p.nz * inset], norm([dir * (Math.sin(a) + 0.02), p.ny * Math.cos(a), p.nz * Math.cos(a)]), KIND.crust)));
  }
  for (let k = 1; k <= 8; k++) {
    const t = k / 8;
    const x = length - dome + dome * (1 - (1 - t) * (1 - t));
    rows.push(prof.map((p) => {
      const [y, z] = [p.y - p.ny * round, p.z - p.nz * round];
      return b.vertex([dir * x, y + (0.5 - y) * t, z * (1 - t)], norm([dir, (y - 0.5) * 0.12 * (1 - t), z * 0.12 * (1 - t)]), KIND.crust);
    }));
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < prof.length; i++) b.quad(rows[j]![i]!, rows[j + 1]![i]!, rows[j + 1]![(i + 1) % prof.length]!, rows[j]![(i + 1) % prof.length]!);
  return b.done();
}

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

function uncutMesh(): MeshData {
  const b = new Builder();
  const rows = uncutRows(150, 9);
  const n = rows[0]!.length;
  const grid = rows.map((row, j) => {
    const lean = j < 6 ? -1 : j > rows.length - 7 ? 1 : 0;
    return row.map((p) => b.vertex(p, norm([lean * 2, p[1] - 0.5, p[2]]), KIND.uncut));
  });
  for (let j = 0; j < grid.length - 1; j++) for (let i = 0; i < n; i++) b.quad(grid[j]![i]!, grid[j]![(i + 1) % n]!, grid[j + 1]![(i + 1) % n]!, grid[j + 1]![i]!);
  return smoothNormals(b.done(), UNCUT.length);
}

/** A torn-looking cube with soft edges. Each side carries its number, so one can keep its crust. */
function croutonMesh(): MeshData {
  const b = new Builder();
  const r = 0.17;
  const marks = [-0.5, -0.47, -0.42, -0.33, -0.15, 0.15, 0.33, 0.42, 0.47, 0.5];
  for (let face = 0; face < 6; face++) {
    const axis = face >> 1;
    const sign = face % 2 ? -1 : 1;
    const grid = marks.map((s) => marks.map((t) => {
      const q: Vec3 = [0, 0, 0];
      q[axis] = sign * 0.5;
      q[(axis + 1) % 3] = s;
      q[(axis + 2) % 3] = t;
      const inner = q.map((v) => Math.max(r - 0.5, Math.min(0.5 - r, v))) as Vec3;
      const n = norm(sub(q, inner));
      return b.vertex([inner[0] + n[0] * r, inner[1] + n[1] * r, inner[2] + n[2] * r], n, KIND.cube + face);
    }));
    for (let i = 0; i < marks.length - 1; i++) for (let j = 0; j < marks.length - 1; j++) b.quad(grid[i]![j]!, grid[i + 1]![j]!, grid[i + 1]![j + 1]!, grid[i]![j + 1]!);
  }
  return b.done();
}

/** `stretch` is how far x is pulled out when drawn; meshes that pass it bring their own rough outward direction. */
function smoothNormals(m: MeshData, stretch = 0): MeshData {
  const { data, index } = m;
  const acc = new Float64Array((data.length / 7) * 3);
  const at = (i: number): Vec3 => [data[i * 7]! * (stretch || 1), data[i * 7 + 1]!, data[i * 7 + 2]!];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const n = cross(sub(at(b!), at(a!)), sub(at(c!), at(a!)));
    for (const k of [a, b, c]) for (let x = 0; x < 3; x++) acc[k! * 3 + x]! += n[x]!;
  }
  for (let i = 0; i < data.length / 7; i++) {
    const p = at(i);
    let n = norm([acc[i * 3]!, acc[i * 3 + 1]!, acc[i * 3 + 2]!]);
    const out: Vec3 = stretch ? [data[i * 7 + 3]!, data[i * 7 + 4]!, data[i * 7 + 5]!] : [p[0], p[1] - 0.2, p[2]];
    if (dot(n, out) < 0) n = [-n[0], -n[1], -n[2]];
    // The shader divides by the stretch, so it goes in here first.
    data.set(stretch ? [n[0] * stretch, n[1], n[2]] : n, i * 7 + 3);
  }
  return m;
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

/** `long` pulls the bun out along x, stands it taller and gives it a hinge: cut open along the front, whole at the back. */
function bunMesh(long: number): MeshData {
  const b = new Builder();
  const rings = 72;
  const grid = BUN.map(([r, y0]) => {
    const y = long ? longY(y0) : y0;
    const row: number[] = [];
    for (let i = 0; i <= rings; i++) {
      const a = (i / rings) * Math.PI * 2;
      const wob = 1 + 0.012 * Math.sin(a * 3 + 1.3) + 0.008 * Math.sin(a * 5 + y * 4);
      const x = Math.cos(a) * r * wob;
      const stretch = long * Math.tanh(Math.cos(a) * 3.2);
      const cut = long ? 0.085 * Math.max(0, Math.min(1, Math.sin(a) * 1.8 - 0.1)) * Math.exp(-(((y0 - 0.117) / 0.014) ** 2)) : 0;
      row.push(b.vertex([x + stretch, y + 0.006 * Math.sin(a * 2 + 2) * r, Math.sin(a) * (r - cut) * wob], [0, 1, 0], KIND.bun));
    }
    return row;
  });
  for (let j = 0; j < grid.length - 1; j++) for (let i = 0; i < rings; i++) b.quad(grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!);
  const m = smoothNormals(b.done());
  // Close the shading seam where the ring meets itself.
  for (const row of grid) for (let k = 3; k < 6; k++) m.data[row[rings]! * 7 + k] = m.data[row[0]! * 7 + k]!;
  // The top closes to a point, where the triangles have no direction of their own.
  for (const v of grid[grid.length - 1]!) m.data.set([0, 1, 0], v * 7 + 3);
  return m;
}

function pebbleMesh(kind: number, rough: number, cells: number): MeshData {
  const m = boxMesh(kind, cells);
  const rnd = (x: number, y: number, z: number) => {
    const s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5;
    return s - Math.floor(s);
  };
  for (let i = 0; i < m.data.length; i += 7) {
    const p = norm([m.data[i]!, m.data[i + 1]!, m.data[i + 2]!]);
    const k = 0.5 * (1 - rough + rough * 2 * rnd(Math.round(p[0] * 20), Math.round(p[1] * 20), Math.round(p[2] * 20)));
    m.data.set([p[0] * k, p[1] * k, p[2] * k, ...p], i);
  }
  return m;
}

/** Where the heap of crumbs runs out, a little different in every direction. */
export const heapEdge = (a: number) => 1.2 * (1 + 0.08 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 3 + 2) + 0.035 * Math.sin(a * 7 + 1) + 0.022 * Math.sin(a * 13 + 4));

/** Height of the crumb heap at `u` of the way from its middle to its edge. */
export const heapHeight = (u: number) => 0.6 * Math.pow(Math.max(0, 1.09 - Math.sqrt(u * u + 0.02)), 1.12) - 0.05 * u;

/** Crumb positions follow the heap; the solid part only fills in behind them, so it stays just under. */
function heapMesh(): MeshData {
  const b = new Builder();
  const [rings, spokes] = [26, 96];
  const grid: number[][] = [];
  for (let j = 0; j <= rings; j++) {
    grid.push([]);
    for (let i = 0; i <= spokes; i++) {
      const a = ((i % spokes) / spokes) * Math.PI * 2;
      const u = j / rings;
      const d = u * heapEdge(a);
      grid[j]!.push(b.vertex([Math.cos(a) * d * 1.12, heapHeight(u) - 0.012 - 0.03 * u ** 6, Math.sin(a) * d * 0.92], [0, 1, 0], KIND.grain));
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < spokes; i++) b.quad(grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!);
  return smoothNormals(b.done());
}

/** Every loose crumb of the heap, packed the way the graphics card wants them. */
export function heapGrit(x: number, count: number): Float32Array {
  const r = seeded(4242);
  const out = new Float32Array(count * FLOATS);
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const edge = heapEdge(a);
    const stray = i % 11 === 0;
    // Even over the heap, thinning out in tongues past the edge.
    const u = stray ? 0.94 + 0.5 * Math.pow(r(), 2.2) : Math.sqrt(r()) * (0.97 + 0.12 * r() * r());
    const size = (stray ? 0.013 : 0.015) + 0.019 * Math.pow(r(), 4) + (i % 61 === 0 ? 0.016 : 0);
    const [px, pz] = [Math.cos(a) * u * edge * 1.12, Math.sin(a) * u * edge * 0.92];
    const y = Math.max(size * 0.3, heapHeight(u) + (r() - 0.45) * 0.012);
    const slope = u < 1 ? (heapHeight(u - 0.03) - heapHeight(u + 0.03)) / 0.06 / edge : 0;
    const n = norm([Math.cos(a) * slope, 1, Math.sin(a) * slope]);
    const q = [r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5];
    const l = Math.hypot(...q) || 1;
    // Strays that would roll off the board stay on it.
    const edgeOf = pz < 0 ? 1.22 : 1.36;
    const z = Math.abs(pz) > edgeOf ? Math.sign(pz) * edgeOf * (0.55 + 0.45 * Math.sqrt(r())) : pz;
    out.set([x + px, y, z, q[0]! / l, q[1]! / l, q[2]! / l, q[3]! / l, size * (0.8 + r() * 0.8), size * (0.6 + r() * 0.5), size * (0.8 + r() * 0.5), 0, 0, 0, r(), Math.max(0, dot(n, LIGHT)), -1, 0, 2], i * FLOATS);
  }
  return out;
}

const MESHES: Record<MeshName, () => MeshData> = {
  slice: sliceMesh,
  uncut: uncutMesh,
  heel: () => heelMesh(-1),
  heelFar: () => heelMesh(1),
  cube: croutonMesh,
  grain: () => pebbleMesh(KIND.grain, 0.28, 2),
  grit: () => pebbleMesh(KIND.grain, 0.2, 1),
  heap: heapMesh,
  seed: () => pebbleMesh(KIND.seed, 0, 4),
  tile: () => boxMesh(KIND.focaccia, 26),
  board: () => boxMesh(KIND.wood, 1),
  ground: () => boxMesh(KIND.ground, 1),
  bun: () => bunMesh(0),
  longBun: () => bunMesh(1.02),
};

const FLOATS = 18;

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

export class BreadRenderer {
  private gl: WebGL2RenderingContext;
  private grit: Float32Array | null = null;
  private program: WebGLProgram;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private meshes = new Map<MeshName, { vao: WebGLVertexArrayObject; count: number; instances: WebGLBuffer }>();
  private shadeTex: WebGLTexture;

  /** Null when the browser can't do it; the caller shows the flat drawing instead. */
  /** Compiles off the main thread where the browser can, so a first visit stays responsive. */
  static async create(canvas: HTMLCanvasElement): Promise<BreadRenderer | null> {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return null;
    try {
      const made = new BreadRenderer(gl);
      const parallel = gl.getExtension("KHR_parallel_shader_compile");
      if (parallel) {
        while (!gl.isContextLost() && !gl.getProgramParameter(made.program, parallel.COMPLETION_STATUS_KHR)) {
          await new Promise((next) => setTimeout(next, 16));
        }
      }
      made.finish();
      return made;
    } catch (error) {
      console.warn(error);
      return null;
    }
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    this.program = program;
    this.shadeTex = gl.createTexture();
  }

  private finish() {
    const { gl, program } = this;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = (gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)).join("\n");
      throw new Error(logs || "link");
    }
    for (const name of ["uViewProj", "uEye", "uOcc", "uOccCount", "uLight"]) this.loc[name] = gl.getUniformLocation(program, name);
    gl.bindTexture(gl.TEXTURE_2D, this.shadeTex);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private mesh(name: MeshName) {
    const found = this.meshes.get(name);
    if (found) return found;
    const { gl } = this;
    const { data, index } = MESHES[name]();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [slot, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]] as const) {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 28, offset);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    for (const [slot, size, offset] of [[3, 3, 0], [4, 4, 12], [5, 3, 28], [6, 4, 40], [7, 4, 56]] as const) {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, FLOATS * 4, offset);
      gl.vertexAttribDivisor(slot, 1);
    }
    const made = { vao, count: index.length, instances };
    this.meshes.set(name, made);
    return made;
  }

  draw(scene: Scene, camera: Camera, width: number, height: number) {
    const { gl, loc } = this;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    const { matrix, eye } = viewProjection(camera, width / height);
    gl.uniformMatrix4fv(loc.uViewProj!, false, matrix);
    gl.uniform3fv(loc.uEye!, eye);
    gl.uniform3fv(loc.uLight!, LIGHT);
    const { shades } = scene;
    const rows = new Float32Array(Math.max(1, shades.length) * 12);
    shades.forEach(({ center, half, lean = 0, round, boardOnly }, i) => rows.set([...center, Math.cos(lean), ...half, Math.sin(lean), round === "heap" ? 2 : round ? 1 : 0, boardOnly ? 1 : 0], i * 12));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shadeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, Math.max(1, shades.length), 0, gl.RGBA, gl.FLOAT, rows);
    gl.uniform1i(loc.uOcc!, 0);
    gl.uniform1i(loc.uOccCount!, shades.length);

    const groups = new Map<MeshName, Piece[]>();
    for (const p of scene.pieces) {
      const g = groups.get(p.mesh);
      if (g) g.push(p);
      else groups.set(p.mesh, [p]);
    }
    if (scene.grit) {
      const { vao, count, instances } = this.mesh("grit");
      gl.bindVertexArray(vao);
      if (this.grit !== scene.grit) {
        gl.bindBuffer(gl.ARRAY_BUFFER, instances);
        gl.bufferData(gl.ARRAY_BUFFER, scene.grit, gl.STATIC_DRAW);
        this.grit = scene.grit;
      }
      gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0, scene.grit.length / FLOATS);
    }
    for (const [name, pieces] of groups) {
      const { vao, count, instances } = this.mesh(name);
      const buf = new Float32Array(pieces.length * FLOATS);
      pieces.forEach((p, i) => {
        buf.set([...p.pos, ...(p.quat ?? [0, 0, 0, 1]), ...p.scale, ...(p.home ?? [0, 0, 0]), p.seed ?? 0, p.toast ?? 0, p.self ?? -1, name === "cube" ? 1 + (p.crust ?? -1) + 1 : 0, name === "heap" ? 1 : (p.wheat ?? 0)], i * FLOATS);
      });
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW);
      gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0, pieces.length);
    }
    gl.bindVertexArray(null);
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
