import { BreadRenderer, type Camera, type Scene } from "./renderer";

interface Surface {
  canvas: HTMLCanvasElement;
  /** Null until `ready` settles, and after it if WebGL can't be used. */
  renderer: BreadRenderer | null;
  ready: Promise<void>;
}

/**
 * Two drawing surfaces for the whole visit: one that lives in the opening, one that prints stills.
 * Reusing them keeps the page inside the browser's limit on WebGL contexts.
 */
const surfaces: Partial<Record<"stage" | "still", Surface>> = {};

export function surface(kind: "stage" | "still"): Surface {
  const have = surfaces[kind];
  if (have) return have;
  const canvas = document.createElement("canvas");
  const open = async () => {
    made.renderer = await BreadRenderer.create(canvas);
  };
  const made: Surface = { canvas, renderer: null, ready: Promise.resolve() };
  made.ready = open();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    made.renderer = null;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    made.ready = open().then(() => void window.dispatchEvent(new Event("resize")));
  });
  surfaces[kind] = made;
  return made;
}

/** Device pixels for a box, capped so a big retina screen doesn't draw more than it needs. */
export function pixels(width: number, height: number, cap = 2.6e6) {
  const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(cap / Math.max(1, width * height)));
  return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
}

/** Draws one picture into an ordinary canvas. False when WebGL isn't available. */
export function printStill(target: HTMLCanvasElement, scene: Scene, camera: Camera): boolean {
  const { canvas, renderer } = surface("still");
  const ctx = target.getContext("2d");
  if (!renderer || !ctx) return false;
  const box = target.getBoundingClientRect();
  const { w, h } = pixels(box.width, box.height);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  renderer.draw(scene, camera, w, h);
  target.width = w;
  target.height = h;
  ctx.drawImage(canvas, 0, 0);
  return true;
}
