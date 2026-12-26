import { quatY, seeded, type Piece, type Scene, type Shade, type Vec3 } from "./shapes";

/** Where each bun sits, as spacing along the board. */
export interface BunSpot {
  kind: "plain" | "hotdog";
  x: number;
  z: number;
  size: number;
}

export function bunScene(spots: BunSpot[]): Scene {
  const pieces: Piece[] = [];
  const shades: Shade[] = [];
  const r = seeded(77);
  const place = (mesh: "bun" | "longBun", x: number, z: number, size: number, turn: number, seed: number, half: Vec3) => {
    pieces.push({ mesh, pos: [x, 0, z], quat: quatY(turn), scale: [size, size, size], home: [seed * 40, 0, 0], seed, wheat: mesh === "longBun" ? 1 : 0, self: shades.length });
    shades.push({ center: [x, size * 0.25, z], half, round: true });
  };
  spots.forEach(({ kind, x, z, size }, i) => {
    if (kind === "hotdog") {
      // Three from the pack, side by side the way they bake.
      [-1, 0, 1].forEach((k) => place("longBun", x + k * 0.03, z + k * size * 0.95, size * 0.96, k * 0.025, 0.2 + k * 0.07, [size * 1.42, size * 0.42, size * 0.46]));
      return;
    }
    place("bun", x, z, size, i * 1.7, 0.13 + i * 0.21, [size * 0.5, size * 0.3, size * 0.5]);
  });
  for (let n = 0; n < 46; n++) {
    const size = 0.012 + 0.02 * Math.pow(r(), 3);
    pieces.push({ mesh: "grain", pos: [(r() - 0.5) * 9, size * 0.3, (r() - 0.35) * 1.9], quat: quatY(r() * 6), scale: [size * 1.4, size, size], seed: r() });
  }
  pieces.push({ mesh: "board", pos: [0, -0.09, 0], scale: [44, 0.18, 2.9] });
  pieces.push({ mesh: "ground", pos: [0, -0.2, 0], scale: [44, 0.02, 9] });
  return { pieces, shades };
}
