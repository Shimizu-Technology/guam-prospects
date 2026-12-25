import { bunScene } from "./bunScene";
import { addSlice, lay, loafScene } from "./loafScene";
import { quatY, type Camera, type Scene } from "./renderer";

/** The smaller pictures: one for each kind of bread that has no good photo of its own. */
export interface Picture {
  scene: Scene;
  camera: (aspect: number) => Camera;
}

const view = (target: Camera["target"], yaw: number, pitch: number, distance: number, wide = 1.45): Picture["camera"] => {
  return (aspect) => ({ target, yaw, pitch, distance: distance * Math.max(0.8, wide / aspect), fov: 0.3, shift: [0, 0] });
};

const board = (scene: Scene, x = 0) => {
  scene.pieces.push({ mesh: "board", pos: [x, -0.09, 0], scale: [44, 0.18, 2.9] }, { mesh: "ground", pos: [x, -0.2, 0], scale: [44, 0.02, 9] });
  return scene;
};

/** A white loaf and a wheat loaf, both just opened. */
export function twoLoaves(): Picture {
  const scene: Scene = { pieces: [], shades: [] };
  for (const [z, right, wheat, seed] of [[-0.72, 0.6, 1, 0.3], [0.62, 0, 0, 0.6]] as const) {
    addSlice(scene, { x: right + 3, angle: 0 }, 3, right + 3, seed, { z, wheat });
    lay(right, 6, 0.115, 1, wheat ? 0.7 : 0.95, 1.1).forEach((l, i) => addSlice(scene, l, 0.115, right - (5 - i) * 0.115, seed + i * 0.09, { z, wheat }));
  }
  return { scene: board(scene), camera: view([0.35, 0.36, 0], 0.72, 0.44, 7.6) };
}

export function croutonsAndCrumbs(): Picture {
  const { scene, centers } = loafScene(3);
  return { scene, camera: view([(centers[3] ?? 0) + 0.2, 0.25, 0], 0.55, 0.42, 7.8) };
}

export function mixedBuns(): Picture {
  return {
    scene: bunScene([
      { kind: "king", x: -0.62, z: -0.55, size: 1.24 },
      { kind: "seeded", x: 0.66, z: -0.3, size: 1 },
      { kind: "hotdog", x: -0.1, z: 0.82, size: 0.5 },
    ]),
    camera: view([0.02, 0.12, 0.05], 0.2, 0.56, 6.7),
  };
}

export function pie(): Picture {
  const scene: Scene = { pieces: [], shades: [] };
  scene.pieces.push({ mesh: "pie", pos: [0, 0, 0], quat: quatY(0.4), scale: [1.8, 1.5, 1.8], seed: 0.4, self: 0 });
  scene.shades.push({ center: [0, 0.1, 0], half: [0.86, 0.2, 0.86], round: true });
  return { scene: board(scene), camera: view([0, 0.05, 0], 0.3, 0.72, 6.9) };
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
