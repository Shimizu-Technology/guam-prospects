import type { Camera } from "./renderer";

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
