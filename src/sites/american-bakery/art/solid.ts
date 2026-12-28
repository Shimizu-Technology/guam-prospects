/** The one eye, the one light and the one flat counter that every drawn thing here shares. */
export type Pt = [x: number, y: number];
export type P3 = [s: number, y: number, w: number];

/** `lift` is how far up a loaf stands while it's cut into cubes. A bag stands where the view says. */
export interface View { x: number; y: number; k: number; lift?: number }
const YAW = 0.9;
const PITCH = 0.4;
/** How far off the eye is. */
export const FAR = 11;
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
/** Towards the eye, along the loaf, up, and across it. */
export const EYE: P3 = [sy * cp, sp, -cy * cp];
export const LIGHT: P3 = norm([0.62, 0.95, 0.12]);
/** Where a shadow falls on the counter for each unit of height. */
const CAST: Pt = [-0.36, -0.5];

function norm([a, b, c]: P3): P3 { const l = Math.hypot(a, b, c); return [a / l, b / l, c / l]; }
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const span = (x: number, a: number, b: number) => ease((x - a) / (b - a));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export const project = (v: View, [s, y, w]: P3): Pt => {
  const X = s * cy + w * sy, Z = s * sy - w * cy;
  const f = FAR / (FAR - (Z * cp + y * sp));
  return [v.x + X * v.k * f, v.y + (Z * sp - y * cp) * v.k * f];
};
export const depth = ([s, y, w]: P3) => (s * sy - w * cy) * cp + y * sp;

/** A place given across, up and towards the eye. */
export const facing = (x: number, y: number, z: number): P3 => [x * cy + z * sy, y, x * sy - z * cy];

export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const crossed = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export type Ctx = CanvasRenderingContext2D;
export function poly(c: Ctx, pts: Pt[], fill: string, seam = 0) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (seam) { c.strokeStyle = fill; c.lineWidth = seam; c.lineJoin = "round"; c.stroke(); }
}

function hull(pts: Pt[]): Pt[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) => { const h: Pt[] = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2]!, h[h.length - 1]!, p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(s), ...half(s.reverse())];
}

export function shadow(c: Ctx, v: View, pts: P3[], fill: string) {
  poly(c, hull(pts.map(([s, y, w]) => project(v, [s + y * CAST[0], 0, w + y * CAST[1]]))), fill);
}


