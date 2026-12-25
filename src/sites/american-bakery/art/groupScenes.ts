import { bunScene } from "./bunScene";
import { addCroutons, addLoaf, addSlice, lay } from "./loafScene";
import { heapGrit, quatY, type Camera, type Scene } from "./renderer";

/** The smaller pictures: one for each kind of bread that has no good photo of its own. */
export interface Picture {
  scene: Scene;
  camera: (aspect: number) => Camera;
}

const view = (target: Camera["target"], yaw: number, pitch: number, distance: number, close = 0.8): Picture["camera"] => {
  return (aspect) => ({ target, yaw, pitch, distance: distance * Math.max(close, 1.45 / aspect), fov: 0.3, shift: [0, 0] });
};

const board = (scene: Scene, x = 0) => {
  scene.pieces.push({ mesh: "board", pos: [x, -0.09, 0], scale: [44, 0.18, 2.9] }, { mesh: "ground", pos: [x, -0.2, 0], scale: [44, 0.02, 9] });
  return scene;
};

/** A white loaf and a wheat loaf, both just opened. */
export function twoLoaves(): Picture {
  const scene: Scene = { pieces: [], shades: [] };
  for (const [z, right, wheat, seed] of [[-0.72, 0.6, 1, 0.3], [0.62, 0, 0, 0.6]] as const) {
    addLoaf(scene, right, right + 3.4, seed, { z, wheat, far: true });
    lay(right, 6, 0.115, 1, wheat ? 0.7 : 0.95, 1.1).forEach((l, i) => addSlice(scene, l, 0.115, right - (5 - i) * 0.115, seed + i * 0.09, { z, wheat }));
  }
  return { scene: board(scene), camera: view([0.35, 0.36, 0], 0.72, 0.44, 7.6) };
}

let grit: Float32Array | undefined;

/** The pile and the heap, pushed together. */
export function croutonsAndCrumbs(): Picture {
  const scene: Scene = { pieces: [], shades: [] };
  addCroutons(scene, -1.25);
  scene.pieces.push({ mesh: "heap", pos: [1.7, 0, 0], scale: [1, 1, 1], seed: 0.4, self: scene.shades.length });
  scene.shades.push({ center: [1.7, 0, 0], half: [1.05, 0.4, 0.86], round: "heap" });
  scene.grit = grit ??= heapGrit(1.7, 20000);
  return { scene: board(scene), camera: view([0.12, 0.15, 0], 0.74, 0.52, 11, 0.94) };
}

export function mixedBuns(): Picture {
  return {
    scene: bunScene([
      { kind: "king", x: -0.62, z: -0.55, size: 1.24 },
      { kind: "seeded", x: 0.66, z: -0.3, size: 1 },
      { kind: "hotdog", x: -0.1, z: 0.82, size: 0.5 },
    ]),
    camera: view([0.02, 0.1, 0.16], 0.2, 0.56, 7.3, 1),
  };
}

/** One loaf for each store: the uncut one and one already opened. */
export function twoStores(): Picture {
  const scene: Scene = { pieces: [], shades: [] };
  addLoaf(scene, -2.95, -0.7, 0.62, { near: true, far: true });
  addLoaf(scene, 1.75, 3.1, 0.2, { far: true });
  lay(1.75, 8, 0.115, 1, 1.05, 1.1).forEach((l, i) => addSlice(scene, l, 0.115, 1.75 - (7 - i) * 0.115, 0.6 + i * 0.09));
  return { scene: board(scene), camera: (aspect) => ({ target: [0, 0.42, 0], yaw: 0.3, pitch: 0.36, distance: Math.max(7.2, 23 / aspect), fov: 0.3, shift: [0, -0.06] }) };
}

/** A tray of focaccia with the near corner already portioned. */
export function focacciaSheet(): Picture {
  const scene: Scene = { pieces: [], shades: [] };
  const [w, d, h] = [0.6, 0.533, 0.27];
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 3; k++) {
      const home: [number, number, number] = [(i - 1.5) * w, 0, (k - 1) * d];
      // The corner nearest us slides out piece by piece.
      const pull = Math.max(0, 2.4 - i - (2 - k) * 1.1) / 2.4;
      const x = home[0] - pull * 0.62;
      const z = home[2] + pull * 0.3;
      scene.pieces.push({ mesh: "tile", pos: [x, h / 2, z], quat: quatY(pull * 0.28 * (k === 2 ? 1 : -0.5)), scale: [w * 0.992, h, d * 0.992], home: [home[0], h / 2, home[2]], seed: 0.21, self: scene.shades.length });
      scene.shades.push({ center: [x, h * 0.42, z], half: [w * 0.48, h * 0.42, d * 0.48] });
    }
  }
  return { scene: board(scene), camera: view([-0.15, 0.05, 0.05], 0.55, 0.62, 7.6) };
}
