/** A small seeded generator, so every bubble and droplet lands in the same place on each render. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const r1 = (n: number) => Math.round(n * 10) / 10;

export interface CubeFace {
  d: string;
  /** 0 is turned away from the light, 1 faces it. */
  light: number;
  inner: string;
}

const CORNERS = [
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
  [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
] as const;
const FACES: [number[], [number, number, number]][] = [
  [[0, 1, 2, 3], [0, 0, -1]],
  [[4, 5, 6, 7], [0, 0, 1]],
  [[0, 1, 5, 4], [0, -1, 0]],
  [[3, 2, 6, 7], [0, 1, 0]],
  [[0, 3, 7, 4], [-1, 0, 0]],
  [[1, 2, 6, 5], [1, 0, 0]],
];

/** The visible faces of a real cube turned by three angles, so tumbled ice never looks stamped. */
export function cube(cx: number, cy: number, size: number, ax: number, ay: number, az: number): CubeFace[] {
  const turn = ([x, y, z]: readonly number[]): [number, number, number] => {
    let [a, b, c] = [x!, y!, z!];
    [b, c] = [b * Math.cos(ax) - c * Math.sin(ax), b * Math.sin(ax) + c * Math.cos(ax)];
    [a, c] = [a * Math.cos(ay) + c * Math.sin(ay), -a * Math.sin(ay) + c * Math.cos(ay)];
    [a, b] = [a * Math.cos(az) - b * Math.sin(az), a * Math.sin(az) + b * Math.cos(az)];
    return [a, b, c];
  };
  const points = CORNERS.map((corner) => {
    const [x, y] = turn(corner);
    return [cx + (x * size) / 2, cy + (y * size) / 2] as const;
  });
  return FACES.map(([ids, normal]) => ({ ids, n: turn(normal) }))
    .filter(({ n }) => n[2] > 0.06)
    .map(({ ids, n }) => {
      const pts = ids.map((i) => points[i]!);
      const mx = pts.reduce((sum, p) => sum + p[0], 0) / 4;
      const my = pts.reduce((sum, p) => sum + p[1], 0) / 4;
      const path = (list: readonly (readonly [number, number])[]) => `M${list.map((p) => `${r1(p[0])} ${r1(p[1])}`).join("L")}Z`;
      return {
        d: path(pts),
        inner: path(pts.map((p) => [lerp(p[0], mx, 0.3), lerp(p[1], my, 0.3)] as const)),
        light: Math.max(0, Math.min(1, 0.5 - n[1] * 0.45 - n[0] * 0.25)),
      };
    });
}
