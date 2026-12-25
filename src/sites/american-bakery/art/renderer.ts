import { FRAG, KIND, VERT } from "./shaders";

/**
 * A small WebGL2 renderer for the drawn bread. It draws only when asked, so a page that isn't
 * being touched costs nothing.
 */
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export type MeshName = "slice" | "cube" | "grain" | "heap" | "board" | "ground" | "bun" | "longBun" | "seed" | "tile" | "pie";

export interface Piece {
  mesh: MeshName;
  pos: Vec3;
  quat?: Quat;
  scale: Vec3;
  /** Position in the uncut loaf, so the crust runs on across the cuts. */
  home?: Vec3;
  seed?: number;
  /** 0 fresh to 1 toasted; for buns, 0 white to 1 wheat. */
  toast?: number;
  /** 0 white flour to 1 wheat. */
  wheat?: number;
  /** Index of this piece's own shadow, which it ignores. */
  self?: number;
}

export interface Shade {
  center: Vec3;
  half: Vec3;
  lean?: number;
  round?: boolean;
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
export function loafProfile(steps = 10): { z: number; y: number; nz: number; ny: number }[] {
  const out: { z: number; y: number; nz: number; ny: number }[] = [];
  const corners = [
    { cz: 0.5, cy: 1, r: 0.11, from: 0 },
    { cz: -0.5, cy: 1, r: 0.11, from: 90 },
    { cz: -0.5, cy: 0, r: 0.07, from: 180 },
    { cz: 0.5, cy: 0, r: 0.07, from: 270 },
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

function smoothNormals(m: MeshData): MeshData {
  const { data, index } = m;
  const acc = new Float64Array((data.length / 7) * 3);
  const at = (i: number): Vec3 => [data[i * 7]!, data[i * 7 + 1]!, data[i * 7 + 2]!];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const n = cross(sub(at(b!), at(a!)), sub(at(c!), at(a!)));
    for (const k of [a, b, c]) for (let x = 0; x < 3; x++) acc[k! * 3 + x]! += n[x]!;
  }
  for (let i = 0; i < data.length / 7; i++) {
    const p = at(i);
    let n = norm([acc[i * 3]!, acc[i * 3 + 1]!, acc[i * 3 + 2]!]);
    if (dot(n, [p[0], p[1] - 0.2, p[2]]) < 0) n = [-n[0], -n[1], -n[2]];
    data.set(n, i * 7 + 3);
  }
  return m;
}

/** Half of a bun's outline, as radius and height: heel, the cut, then the crown. */
const BUN: [number, number][] = (() => {
  const out: [number, number][] = [[0, 0], [0.2, 0], [0.36, 0], [0.42, 0.006], [0.455, 0.022], [0.478, 0.05], [0.489, 0.085], [0.492, 0.12], [0.49, 0.148], [0.483, 0.158], [0.483, 0.163], [0.491, 0.173]];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * (Math.PI / 2);
    // A crown that stays full at the shoulder and levels off on top.
    out.push([0.5 * Math.pow(Math.cos(a), 0.86), 0.2 + 0.305 * Math.pow(Math.sin(a), 0.92)]);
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
  return { y: 0.2, slope: 4 };
}

/** `long` pulls the bun out along x. */
function bunMesh(long: number): MeshData {
  const b = new Builder();
  const rings = 72;
  const grid = BUN.map(([r, y]) => {
    const row: number[] = [];
    for (let i = 0; i <= rings; i++) {
      const a = (i / rings) * Math.PI * 2;
      const wob = 1 + 0.012 * Math.sin(a * 3 + 1.3) + 0.008 * Math.sin(a * 5 + y * 4);
      const x = Math.cos(a) * r * wob;
      const stretch = long * Math.tanh(Math.cos(a) * 3.2) * Math.min(1, r / 0.2);
      row.push(b.vertex([x + stretch, y + 0.006 * Math.sin(a * 2 + 2) * r, Math.sin(a) * r * wob], [0, 1, 0], KIND.bun));
    }
    return row;
  });
  for (let j = 0; j < grid.length - 1; j++) for (let i = 0; i < rings; i++) b.quad(grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!);
  const m = smoothNormals(b.done());
  // Close the shading seam where the ring meets itself.
  for (const row of grid) for (let k = 3; k < 6; k++) m.data[row[rings]! * 7 + k] = m.data[row[0]! * 7 + k]!;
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

/** A pie in outline: crimped rim, filling just below it. */
function pieMesh(): MeshData {
  const b = new Builder();
  const outline: [number, number, number][] = [
    [0, 0.128, KIND.filling], [0.2, 0.13, KIND.filling], [0.36, 0.128, KIND.filling], [0.425, 0.118, KIND.filling],
    [0.425, 0.118, KIND.pastry], [0.44, 0.15, KIND.pastry], [0.462, 0.178, KIND.pastry], [0.485, 0.182, KIND.pastry], [0.508, 0.165, KIND.pastry], [0.512, 0.14, KIND.pastry], [0.49, 0.118, KIND.pastry], [0.44, 0.06, KIND.pastry], [0.39, 0, KIND.pastry],
  ];
  const spokes = 216;
  const grid = outline.map(([r, y, kind], j) => {
    const row: number[] = [];
    for (let i = 0; i <= spokes; i++) {
      const a = ((i % spokes) / spokes) * Math.PI * 2;
      const crimp = j > 4 && j < 11 ? Math.sin(a * 27) : 0;
      const d = r + 0.011 * crimp;
      row.push(b.vertex([Math.cos(a) * d, y + 0.013 * crimp, Math.sin(a) * d], [0, 1, 0], kind));
    }
    return row;
  });
  for (let j = 0; j < grid.length - 1; j++) {
    if (j === 3) continue;
    for (let i = 0; i < spokes; i++) b.quad(grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!);
  }
  const m = smoothNormals(b.done());
  for (const row of grid.slice(0, 4)) for (const v of row) m.data.set([0, 1, 0], v * 7 + 3);
  return m;
}

/** Height of the crumb heap at a distance from its middle. */
export const heapHeight = (d: number) => 0.74 * Math.pow(Math.max(0, 1 - d / 1.3), 1.3);

function heapMesh(): MeshData {
  const b = new Builder();
  const [rings, spokes] = [26, 72];
  const grid: number[][] = [];
  for (let j = 0; j <= rings; j++) {
    grid.push([]);
    for (let i = 0; i <= spokes; i++) {
      const a = ((i % spokes) / spokes) * Math.PI * 2;
      const d = (j / rings) * 1.3 * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7));
      const y = heapHeight((j / rings) * 1.3) + 0.012 * Math.sin(a * 5 + j) * (1 - j / rings);
      grid[j]!.push(b.vertex([Math.cos(a) * d * 1.12, y - 0.004, Math.sin(a) * d * 0.92], [0, 1, 0], KIND.grain));
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < spokes; i++) b.quad(grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!);
  return smoothNormals(b.done());
}

const MESHES: Record<MeshName, () => MeshData> = {
  slice: sliceMesh,
  cube: () => boxMesh(KIND.crumb, 5),
  grain: () => pebbleMesh(KIND.grain, 0.28, 2),
  heap: heapMesh,
  seed: () => pebbleMesh(KIND.seed, 0, 4),
  tile: () => boxMesh(KIND.focaccia, 8),
  pie: pieMesh,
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

/** Where a point in the scene lands on the canvas, 0 to 1 from the top left. */
export function project(cam: Camera, aspect: number, p: Vec3): { x: number; y: number; depth: number } {
  const { matrix: m } = viewProjection(cam, aspect);
  const clip = (i: number) => m[i]! * p[0] + m[4 + i]! * p[1] + m[8 + i]! * p[2] + m[12 + i]!;
  const depth = clip(3);
  return { x: 0.5 + clip(0) / depth / 2, y: 0.5 - clip(1) / depth / 2, depth };
}

export const LIGHT = norm([-0.62, 0.86, 0.36]);

export class BreadRenderer {
  private gl: WebGL2RenderingContext;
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
    shades.forEach(({ center, half, lean = 0, round }, i) => rows.set([...center, Math.cos(lean), ...half, Math.sin(lean), round ? 1 : 0], i * 12));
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
    for (const [name, pieces] of groups) {
      const { vao, count, instances } = this.mesh(name);
      const buf = new Float32Array(pieces.length * FLOATS);
      pieces.forEach((p, i) => {
        buf.set([...p.pos, ...(p.quat ?? [0, 0, 0, 1]), ...p.scale, ...(p.home ?? [0, 0, 0]), p.seed ?? 0, p.toast ?? 0, p.self ?? -1, name === "cube" ? 1 : 0, name === "heap" ? 1 : (p.wheat ?? 0)], i * FLOATS);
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
