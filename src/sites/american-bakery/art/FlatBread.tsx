import { useMemo } from "react";
import { BUN, heapEdge, heapHeight, HEEL, LIGHT, loafProfile, longY, projector, seeded, uncutRows, type Camera, type Piece, type Scene, type Vec3 } from "./shapes";

/**
 * The same scene as plain shapes, from the same geometry, for a build without the pictures.
 */
const turn = ([x, y, z, w]: number[], [a, b, c]: Vec3): Vec3 => {
  const t = [2 * (y! * c - z! * b), 2 * (z! * a - x! * c), 2 * (x! * b - y! * a)];
  return [a + w! * t[0]! + y! * t[2]! - z! * t[1]!, b + w! * t[1]! + z! * t[0]! - x! * t[2]!, c + w! * t[2]! + x! * t[1]! - y! * t[0]!];
};
const mix = (a: string, b: string, share: number) => `color-mix(in srgb, ${a} ${Math.round(100 * Math.min(1, Math.max(0, share)))}%, ${b})`;
const shade = (light: string, dark: string, n: Vec3) => mix(light, dark, 0.25 + 0.94 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]));
const circle = (steps: number) => Array.from({ length: steps }, (_, i) => (i / steps) * Math.PI * 2);
const RING = circle(36);

interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  opacity?: number;
}

function draw(scene: Scene, camera: Camera, width: number, height: number): Shape[] {
  const { land, eye } = projector(camera, width / height);
  const at = (p: Vec3) => {
    const s = land(p);
    return { x: s.x * width, y: s.y * height, depth: s.depth };
  };
  const seen = (p: Vec3, n: Vec3) => (eye[0] - p[0]) * n[0] + (eye[1] - p[1]) * n[1] + (eye[2] - p[2]) * n[2] > 0;
  const poly = (points: Vec3[], look: Omit<Shape, "d">): Shape[] => {
    const q = points.map(at);
    if (q.some((p) => p.depth < 0.6)) return [];
    return [{ d: `M${q.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}Z`, ...look }];
  };
  /** Many small round marks in one path. */
  const dots = (points: Vec3[], stroke: string, size: number, opacity?: number): Shape[] => {
    const q = points.map(at).filter((p) => p.depth > 0.6 && p.x > -5 && p.x < width + 5);
    if (!q.length) return [];
    return [{ d: q.map((p) => `M${p.x.toFixed(1)} ${p.y.toFixed(1)}h.01`).join(""), stroke, width: (size * height) / (q[0]!.depth * camera.fov), opacity }];
  };
  const place = (p: Piece, v: Vec3): Vec3 => {
    const w = turn(p.quat ?? [0, 0, 0, 1], [v[0] * p.scale[0], v[1] * p.scale[1], v[2] * p.scale[2]]);
    return [w[0] + p.pos[0], w[1] + p.pos[1], w[2] + p.pos[2]];
  };
  const spin = (p: Piece, n: Vec3) => turn(p.quat ?? [0, 0, 0, 1], n);
  const profile = loafProfile(4);
  const next = <T,>(list: T[], i: number) => list[(i + 1) % list.length]!;
  const crust = (p: Piece, n: Vec3) => (p.wheat ? shade("#b97b45", "#6d3b1a", n) : shade("#dda05a", "#8a4c1e", n));

  const layers: { depth: number; shapes: Shape[] }[] = [];
  const add = (depth: number, shapes: Shape[]) => shapes.length && layers.push({ depth, shapes });
  const buns = scene.pieces.filter((p) => p.mesh === "bun");
  const loose: Vec3[] = [];
  const seeds = new Map<Piece, Vec3[][]>();

  for (const p of scene.pieces) {
    const own = p.self === undefined ? undefined : scene.shades[p.self];
    const depth = at(own ? own.center : p.pos).depth;
    if (p.mesh === "slice") {
      const shapes = profile.flatMap((a, i) => {
        const b = next(profile, i);
        const n = spin(p, [0, a.ny, a.nz]);
        if (!seen(place(p, [-0.5, a.y, a.z]), n)) return [];
        const fill = crust(p, n);
        return poly([place(p, [-1, a.y, a.z]), place(p, [0, a.y, a.z]), place(p, [0, b.y, b.z]), place(p, [-1, b.y, b.z])], { fill, stroke: fill, width: 0.8 });
      });
      const n = spin(p, [-1, 0, 0]);
      // Two closed lengths that meet are one loaf, so the cut between them isn't drawn.
      const meets = p.scale[0] > 0.3 && scene.pieces.some((q) => q.mesh === "slice" && !q.quat && q.pos[2] === p.pos[2] && Math.abs(q.pos[0] - p.pos[0] + p.scale[0]) < 0.004);
      if (!meets && seen(place(p, [-1, 0.5, 0]), n)) {
        shapes.push(...poly(profile.map((a) => place(p, [-1, a.y, a.z])), { fill: p.wheat ? shade("#cf9f6c", "#8e5c30", n) : mix(shade("#ffe9a6", "#d9ad5c", n), shade("#fdf2da", "#dcb98a", n), p.toast ?? 0), stroke: p.wheat ? "#7d4a20" : "#a8662c", width: 1.6 }));
        const r = seeded(Math.round((p.seed ?? 0.5) * 9973) + 7);
        shapes.push(...dots(Array.from({ length: 26 }, () => place(p, [-1, 0.1 + r() * 0.8, (r() - 0.5) * 0.82])), p.wheat ? "#a87340" : p.toast ? "#d8ab58" : "#e6c594", 0.012));
      }
      add(depth, shapes);
    } else if (p.mesh === "heel" || p.mesh === "heelFar") {
      const dir = p.mesh === "heel" ? -1 : 1;
      const { length, round } = HEEL;
      const rings = [0, 22, 45, 68, 90].map((deg) => {
        const a = (deg * Math.PI) / 180;
        const inset = round * (1 - Math.cos(a));
        return { a, points: profile.map((q): Vec3 => place(p, [dir * (length - round + round * Math.sin(a)), q.y - q.ny * inset, q.z - q.nz * inset])) };
      });
      const start = profile.map((q) => place(p, [0, q.y, q.z]));
      const shapes = [{ a: 0, points: start }, ...rings].slice(0, -1).flatMap(({ a, points }, k) =>
        profile.flatMap((q, i) => {
          const mid = a + (k ? 0.19 : 0);
          const n: Vec3 = [dir * Math.sin(mid), q.ny * Math.cos(mid), q.nz * Math.cos(mid)];
          const ahead = rings[k]!.points;
          if (!seen(points[i]!, n)) return [];
          const fill = crust(p, n);
          return poly([points[i]!, ahead[i]!, next(ahead, i), next(points, i)], { fill, stroke: fill, width: 0.8 });
        }),
      );
      if (seen(rings[4]!.points[0]!, [dir, 0, 0])) {
        const fill = crust(p, [dir, 0, 0]);
        shapes.push(...poly(rings[4]!.points, { fill, stroke: fill, width: 0.8 }));
      }
      add(depth + dir * 0.01, shapes);
    } else if (p.mesh === "uncut") {
      const rows = uncutRows(40, 3).map((row) => row.map((v) => place(p, v)));
      const shapes: Shape[] = [];
      for (let j = 0; j < rows.length - 1; j++) {
        rows[j]!.forEach((a, i) => {
          const [b, c, d] = [next(rows[j]!, i), next(rows[j + 1]!, i), rows[j + 1]![i]!];
          const [u, v] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - b[0], d[1] - b[1], d[2] - b[2]]] as Vec3[];
          let n: Vec3 = [u![1] * v![2] - u![2] * v![1], u![2] * v![0] - u![0] * v![2], u![0] * v![1] - u![1] * v![0]];
          const l = Math.hypot(...n) || 1;
          const mid = p.pos[0] + Math.min(p.scale[0] - 0.3, Math.max(0.3, a[0] - p.pos[0]));
          const sign = n[0] * (a[0] - mid) + n[1] * (a[1] - 0.5) + n[2] * a[2] < 0 ? -1 : 1;
          n = [(n[0] * sign) / l, (n[1] * sign) / l, (n[2] * sign) / l];
          if (!seen(a, n)) return;
          const top = Math.min(1, Math.max(0, (a[1] - 0.8) / 0.22));
          const fill = shade(mix("#e09a4e", "#f3d387", top), mix("#a8642a", "#c08d3f", top), n);
          shapes.push(...poly([a, b, c, d], { fill, stroke: fill, width: 0.8 }));
        });
      }
      add(depth, shapes);
    } else if (p.mesh === "cube" || p.mesh === "tile") {
      const r = seeded(Math.round((p.seed ?? 0.5) * 9973) + Math.round(p.pos[0] * 40) + 60);
      const shapes: Shape[] = [];
      for (let face = 0; face < 6; face++) {
        const axis = face >> 1;
        const sign = face % 2 ? -1 : 1;
        const on = (s: number, t: number): Vec3 => {
          const v: Vec3 = [0, 0, 0];
          v[axis] = sign * 0.5;
          v[(axis + 1) % 3] = s / 2;
          v[(axis + 2) % 3] = t / 2;
          return place(p, v);
        };
        const flat: Vec3 = [0, 0, 0];
        flat[axis] = sign;
        const n = spin(p, flat);
        if (!seen(on(0, 0), n)) continue;
        const marks = Array.from({ length: 5 }, () => on((r() - 0.5) * 1.5, (r() - 0.5) * 1.5));
        if (p.mesh === "cube") {
          const fill = p.crust === face ? shade("#c98a4a", "#8a4c1e", n) : shade("#f6e4c2", "#bf9058", n);
          // A thick outline of the same color rounds the corners off.
          shapes.push(...poly([on(-0.9, -0.9), on(0.9, -0.9), on(0.9, 0.9), on(-0.9, 0.9)], { fill, stroke: fill, width: 3 }), ...dots(marks.slice(0, 3), "#d3ab74", 0.013, 0.7));
        } else {
          const home = p.home ?? [0, 0, 0];
          const outer = Math.abs(home[axis]! + sign * p.scale[axis]! * 0.5) > (axis === 0 ? 1.17 : 0.77);
          const fill = axis === 1 || outer ? shade("#dd9a4c", "#96561f", n) : shade("#fbeccd", "#d0a873", n);
          shapes.push(...poly([on(-1, -1), on(1, -1), on(1, 1), on(-1, 1)], { fill, stroke: "#9a5a22", width: 0.8 }));
          for (const [s, t] of axis === 1 ? [[-0.5, -0.45], [0.45, -0.5], [0, 0.05], [-0.45, 0.55], [0.55, 0.5]] as const : [])
            shapes.push(...poly(circle(12).map((a) => on(s + Math.cos(a) * 0.17, t + Math.sin(a) * 0.17)), { fill: "#cd8a3d" }));
          if (axis === 1) shapes.push(...dots(Array.from({ length: 16 }, () => on((r() - 0.5) * 1.8, (r() - 0.5) * 1.8)), "#5a4a20", 0.016));
        }
      }
      add(depth, shapes);
    } else if (p.mesh === "heap") {
      const [x] = p.pos;
      const spot = (u: number, a: number): Vec3 => [x + Math.cos(a) * u * heapEdge(a) * 1.12, Math.max(0, heapHeight(u)), Math.max(-1.22, Math.min(1.36, Math.sin(a) * u * heapEdge(a) * 0.92))];
      const shapes: Shape[] = [];
      for (let k = 0; k <= 22; k++) shapes.push(...poly(circle(72).map((a) => spot(1 - k / 23, a)), { fill: mix("#edcf98", "#b07b42", 0.2 + k * 0.034) }));
      const r = seeded(77);
      for (const [color, size, count] of [["#a06c37", 0.022, 420], ["#f7e3b8", 0.022, 620], ["#d9a55e", 0.026, 320]] as const) {
        const marks = Array.from({ length: count }, (_, i) => spot(i % 5 ? Math.sqrt(r()) * 0.99 : 0.95 + r() * r() * 0.4, r() * Math.PI * 2));
        shapes.push(...dots(marks, color, size));
      }
      add(depth, shapes);
    } else if (p.mesh === "bun" || p.mesh === "longBun") {
      const long = p.mesh === "longBun";
      const ring = (r: number, y: number, list = RING) => list.map((a) => place(p, [Math.cos(a) * r + (long ? 1.02 * Math.tanh(Math.cos(a) * 3.2) : 0), long ? longY(y) : y, Math.sin(a) * r]));
      const shapes: Shape[] = [];
      BUN.forEach(([r, y], i) => {
        if (i < 3) return;
        const fill = y < 0.115 ? mix("#efd5a4", "#cda064", y / 0.09) : mix(mix("#dc9f58", "#b86f30", (y - 0.25) / 0.25), "#ecca90", (y - 0.12) / 0.16);
        shapes.push(...poly(ring(r, y), { fill }));
        // The slicer's line; on a hot dog bun it opens along the front only.
        if (i === 10) shapes.push(...poly(ring(r + 0.004, y, long ? RING.filter((a) => Math.sin(a) > 0.1) : RING), { fill: "none", stroke: long ? "#8a5526" : "#c99b5e", width: long ? 2 : 1 }));
      });
      add(depth, shapes);
    } else if (p.mesh === "seed") {
      const bun = buns.reduce((best, b) => (Math.hypot(b.pos[0] - p.pos[0], b.pos[2] - p.pos[2]) < Math.hypot(best.pos[0] - p.pos[0], best.pos[2] - p.pos[2]) ? b : best), buns[0]!);
      if (seen(p.pos, spin(p, [0, 1, 0]))) seeds.set(bun, [...(seeds.get(bun) ?? []), circle(8).map((a) => place(p, [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]))]);
    } else if (p.mesh === "grain") loose.push(p.pos);
  }
  for (const [bun, list] of seeds) add(at(bun.pos).depth - 0.2, list.flatMap((points) => poly(points, { fill: "#f8e8c4", stroke: "#b9823f", width: 0.5 })));

  // The board, its grain, and the shade under everything.
  const x0 = camera.target[0] - 4.2;
  const x1 = camera.target[0] + 14;
  const under: Shape[] = [
    ...poly([[x0, 0, -1.45], [x1, 0, -1.45], [x1, 0, 1.45], [x0, 0, 1.45]], { fill: "#80543a" }),
    ...[-1.2, -0.86, -0.6, -0.2, 0.12, 0.5, 0.78, 1.16].flatMap((z, i) => poly([[x0, 0, z], [x1, 0, z + 0.05], [x1, 0, z + 0.075 + (i % 3) * 0.02], [x0, 0, z + 0.03]], { fill: "#6d4430", opacity: 0.6 })),
    ...poly([[x0, 0, 1.45], [x1, 0, 1.45], [x1, -0.18, 1.45], [x0, -0.18, 1.45]], { fill: "#b98d5c" }),
  ];
  for (const { center: [x, y, z], half: [a, b, c], round } of scene.shades) {
    if (y - b > 0.12) continue;
    const spot = round ? RING.map((t): Vec3 => [x + 0.09 + Math.cos(t) * a * 1.12, 0, z - 0.03 + Math.sin(t) * c * 1.12]) : ([[x - a, 0, z + c + 0.03], [x + a + 0.12, 0, z + c + 0.03], [x + a + 0.3, 0, z - c - 0.1], [x - a, 0, z - c - 0.1]] as Vec3[]);
    under.push(...poly(spot, { fill: "#4b2a1a", opacity: round ? 0.5 : 0.45 }));
  }
  return [...under, ...dots(loose, "#efcf9c", 0.02), ...layers.sort((a, b) => b.depth - a.depth).flatMap((l) => l.shapes)];
}

export function FlatBread({ scene, camera, width, height }: { scene: Scene; camera: Camera; width: number; height: number }) {
  const shapes = useMemo(() => draw(scene, camera, width, height), [scene, camera, width, height]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {shapes.map((s, i) => (
        <path key={i} d={s.d} style={{ fill: s.fill ?? "none", stroke: s.stroke }} strokeWidth={s.width} opacity={s.opacity} strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  );
}
