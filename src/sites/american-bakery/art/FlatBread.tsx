import { useMemo } from "react";
import { heapHeight, LIGHT, loafProfile, project, type Camera, type Piece, type Scene, type Vec3 } from "./renderer";

/**
 * The same scene as plain shapes, from the same geometry, for browsers without WebGL.
 */
const turn = ([x, y, z, w]: number[], [a, b, c]: Vec3): Vec3 => {
  const t = [2 * (y! * c - z! * b), 2 * (z! * a - x! * c), 2 * (x! * b - y! * a)];
  return [a + w! * t[0]! + y! * t[2]! - z! * t[1]!, b + w! * t[1]! + z! * t[0]! - x! * t[2]!, c + w! * t[2]! + x! * t[1]! - y! * t[0]!];
};
const shade = (light: string, dark: string, n: Vec3) => {
  const l = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  return `color-mix(in srgb, ${light} ${Math.round(25 + 75 * Math.min(1, l * 1.25))}%, ${dark})`;
};

interface Shape {
  d: string;
  fill: string;
  depth: number;
  stroke?: string;
}

export function FlatBread({ scene, camera, width, height }: { scene: Scene; camera: Camera; width: number; height: number }) {
  const shapes = useMemo(() => {
    const at = (p: Vec3) => {
      const s = project(camera, width / height, p);
      return { x: s.x * width, y: s.y * height, depth: s.depth };
    };
    const poly = (points: Vec3[], fill: string, stroke?: string, depth?: number): Shape | null => {
      const q = points.map(at);
      if (q.some((p) => p.depth < 0.6)) return null;
      return { d: `M${q.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}Z`, fill, stroke, depth: depth ?? q.reduce((s, p) => s + p.depth, 0) / q.length };
    };
    const facing = (points: Vec3[]) => {
      const [a, b, c] = points.map(at);
      return (b!.x - a!.x) * (c!.y - a!.y) - (b!.y - a!.y) * (c!.x - a!.x) < 0;
    };
    const place = (p: Piece, v: Vec3): Vec3 => {
      const w = turn(p.quat ?? [0, 0, 0, 1], [v[0] * p.scale[0], v[1] * p.scale[1], v[2] * p.scale[2]]);
      return [w[0] + p.pos[0], w[1] + p.pos[1], w[2] + p.pos[2]];
    };
    const spin = (p: Piece, n: Vec3) => turn(p.quat ?? [0, 0, 0, 1], n);
    const board: Shape[] = [];
    const out: Shape[] = [];
    const push = (list: Shape[], s: Shape | null) => s && list.push(s);
    const x0 = camera.target[0] - 4.2;
    const x1 = camera.target[0] + 14;
    push(board, poly([[x0, 0, -1.45], [x1, 0, -1.45], [x1, 0, 1.45], [x0, 0, 1.45]], "#80543a"));
    push(board, poly([[x0, 0, 1.45], [x1, 0, 1.45], [x1, -0.18, 1.45], [x0, -0.18, 1.45]], "#b98d5c"));
    const profile = loafProfile(4);
    for (const p of scene.pieces) {
      if (p.mesh === "slice") {
        const depth = at(place(p, [-0.5, 0.5, 0])).depth;
        profile.forEach((a, i) => {
          const b = profile[(i + 1) % profile.length];
          const quad = [place(p, [-1, a.y, a.z]), place(p, [0, a.y, a.z]), place(p, [0, b!.y, b!.z]), place(p, [-1, b!.y, b!.z])];
          if (!facing(quad)) return;
          const fill = shade("#dda05a", "#8a4c1e", spin(p, [0, a.ny, a.nz]));
          push(out, poly(quad, fill, fill, depth));
        });
        push(out, poly(profile.map((a) => place(p, [-1, a.y, a.z])), shade("#fdf2da", "#dcb98a", spin(p, [-1, 0, 0])), "#a8662c", depth - 0.001));
      } else if (p.mesh === "cube") {
        for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]] as Vec3[][]) {
          const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => place(p, [0, 1, 2].map((i) => (n![i]! + u![i]! * s! + v![i]! * t!) / 2) as Vec3));
          if (facing(c)) push(out, poly(c, shade("#ecbf80", "#a5672f", spin(p, n!)), "#8f5423"));
        }
      } else if (p.mesh === "heap") {
        const ring = Array.from({ length: 40 }, (_, i) => (i / 40) * Math.PI * 2);
        for (let k = 0; k < 26; k++) {
          const r = 1.3 * (1 - k / 26);
          push(out, poly(ring.map((a) => [p.pos[0] + Math.cos(a) * r * 1.12, heapHeight(r), Math.sin(a) * r * 0.92]), `color-mix(in srgb, #f3dcb0 ${28 + k * 2.6}%, #b98247)`, undefined, 100 - k));
        }
      } else if (p.mesh === "bun" || p.mesh === "longBun") {
        const l = p.mesh === "longBun" ? 1.02 : 0;
        const ring = Array.from({ length: 40 }, (_, i) => (i / 40) * Math.PI * 2);
        const dome = Array.from({ length: 18 }, (_, i) => {
          const a = (i / 18) * (Math.PI / 2);
          return [0.5 * Math.cos(a), 0.2 + 0.3 * Math.sin(a), `color-mix(in srgb, #b86f30 ${Math.round(Math.sin(a) * 100)}%, #e0a662)`] as const;
        });
        for (const [r, y, fill] of [[0.47, 0.02, "#c99b5e"], [0.49, 0.06, "#d9b27a"], [0.49, 0.1, "#e0bd86"], [0.48, 0.15, "#efd5a4"], ...dome] as const) {
          push(out, poly(ring.map((a) => place(p, [Math.cos(a) * r + l * Math.tanh(Math.cos(a) * 3.2), y, Math.sin(a) * r])), fill, undefined, at(p.pos).depth - y * 0.1));
        }
      }
    }
    return [...board, ...out.sort((a, b) => b.depth - a.depth)];
  }, [scene, camera, width, height]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {shapes.map((s, i) => (
        <path key={i} d={s.d} style={{ fill: s.fill, stroke: s.stroke }} strokeWidth={0.8} strokeLinejoin="round" />
      ))}
    </svg>
  );
}
