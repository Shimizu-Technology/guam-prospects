/** The smaller drawings, made with the same loaf and bags as the opening. */
import { draw, SHADE, viewAt } from "./loaf";
import { drawSheet } from "./sheet";
import type { Ctx } from "./solid";

const BLUE = "#3f58a6";
const ground = (c: Ctx, w: number, h: number) => {
  c.fillStyle = BLUE;
  c.fillRect(0, 0, w, h);
};

export function paintSliced(c: Ctx, w: number, h: number) {
  ground(c, w, h);
  draw(c, viewAt(2, { left: w * 0.06, right: w * 0.95, top: h * 0.08, bottom: h * 0.92 }, -h), 2, SHADE);
}

/** Croutons and crumbs, side by side. */
export function paintBags(c: Ctx, w: number, h: number) {
  ground(c, w, h);
  const k = Math.min(h / 2.75, w / 4.5), foot = h / 2 + k * 1.13;
  draw(c, { x: w / 2 - k * 1.12, y: foot, k }, 3, SHADE, { loose: false });
  draw(c, { x: w / 2 + k * 1.12, y: foot, k }, 4, SHADE, { loose: false });
}

export function paintCrumbs(c: Ctx, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  draw(c, viewAt(4, { left: 12, right: w - 12, top: 8, bottom: h - 8 }, -h), 4, "#e5cfa4");
}

export function paintSheet(c: Ctx, w: number, h: number) {
  drawSheet(c, w, h, "#d9bf92");
}

/** The same sheet on the blue counter, for the list. */
export function paintFocaccia(c: Ctx, w: number, h: number) {
  drawSheet(c, w, h, SHADE);
  c.globalCompositeOperation = "destination-over";
  ground(c, w, h);
  c.globalCompositeOperation = "source-over";
}
