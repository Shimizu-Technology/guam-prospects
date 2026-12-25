import { cells, fbm, noise, smoothstep } from "./math.mjs";

/** Coarse ground beef: short crumbles pressed together, with flecks of fat between them. */
const crumble = (x, y, z) => cells(x * 7.5 + 0.7 * noise(x * 5, y * 5, z * 5), y * 7.5, z * 7.5 + 0.9 * noise(x * 6, y * 6, z * 6 + 9));
export const grindBump = (x, y, z) => 0.05 * smoothstep(0.2, 0.8, crumble(x, y, z)) + 0.02 * fbm(x * 5, y * 5, z * 5, 2) - 0.02;
export function grindSurface([x, y, z], n) {
  const fleck = cells(x * 5.2 + 3 + noise(x * 9, z * 9), y * 7, z * 7 + noise(x * 9, z * 9, 4)) < 0.2 + 0.15 * noise(x * 4, y * 4, z * 4);
  return { mat: fleck ? 2 : n[1] > 0.35 ? 1 : 0, hatch: 0, tone: 0.95, add: 0.14 - 0.4 * smoothstep(0.4, 0.8, crumble(x, y, z)), gloss: 24, wet: 0.7 };
}
