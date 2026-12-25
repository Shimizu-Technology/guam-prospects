import type { LoafView } from "./loafScene";
import { projector, type Camera, type Scene, type Vec3 } from "./renderer";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const along = (values: number[], at: number) => {
  const v = Math.min(values.length - 1, Math.max(0, at));
  const i = Math.min(values.length - 2, Math.floor(v));
  return mix(values[i]!, values[i + 1]!, v - i);
};

/** Two compositions of the same loaf: a low diagonal on a wide screen, a steeper climb on a phone. */
const WIDE = {
  yaw: [0.66, 0.62, 0.6, 0.6, 0.6],
  pitch: [0.36, 0.34, 0.32, 0.36, 0.4],
  distance: [9.1, 9.2, 9.4, 9.6, 9.6],
  dx: [1.42, 1.0, 0.8, 0.1, 0],
  shift: [0, -0.28] as [number, number],
};
const TALL = {
  yaw: [0.86, 0.84, 0.74, 0.7, 0.62],
  pitch: [0.44, 0.44, 0.42, 0.44, 0.46],
  distance: [8.4, 8.2, 8.2, 8.8, 9.4],
  dx: [0.3, 0.1, 0.15, 0, 0],
  shift: [0, -0.33] as [number, number],
};

export function loafCamera(at: number, centers: number[], aspect: number): Camera {
  const set = aspect > 1.25 ? WIDE : TALL;
  return {
    target: [along(centers, at) + along(set.dx, at), 0.4, 0],
    yaw: along(set.yaw, at),
    pitch: along(set.pitch, at),
    distance: along(set.distance, at) * (aspect > 1.25 ? Math.max(1, 1.65 / aspect) : Math.max(1, 0.98 / aspect)),
    fov: 0.32,
    shift: set.shift,
  };
}

/** A line of text over the picture, in pixels from the picture's top left. */
export interface Line {
  right: number;
  bottom: number;
}

/** The highest points of the bread, close enough together that nothing slips between them. */
function* crown({ shades }: Scene): Generator<Vec3> {
  for (const { center: [x, y, z], half: [a, b, c], lean = 0, round } of shades) {
    if (round) {
      const top = round === "heap" ? 0.62 : y + b;
      yield [x, top, z];
      continue;
    }
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    const steps = Math.max(1, Math.ceil(a / 0.15));
    for (let i = -steps; i <= steps; i++) {
      const u = (i / steps) * a;
      const [px, py] = [x + u * cos - b * sin, y + u * sin + b * cos];
      yield [px, py, z - c];
      yield [px, py, z + c];
    }
  }
}

const GAP = 10;

/**
 * The camera for the opening. Wherever bread would pass behind the words, the whole board drops
 * just enough to stay below them, easing off to the sides so the drop is never sudden.
 */
export function stageCamera(at: number, view: LoafView, w: number, h: number, lines: Line[]): Camera {
  const camera = loafCamera(at, view.centers, w / h);
  if (!lines.length) return camera;
  const { land } = projector(camera, w / h);
  let drop = 0;
  for (const point of crown(view.scene)) {
    const p = land(point);
    if (p.depth < 1) continue;
    const [x, y] = [p.x * w, p.y * h];
    for (const { right, bottom } of lines) {
      const aside = Math.max(0, x - right - GAP) + Math.max(0, -x);
      drop = Math.max(drop, bottom + GAP - aside * 1.15 - y);
    }
  }
  return { ...camera, shift: [camera.shift[0], camera.shift[1] - (2 * drop) / h] };
}
