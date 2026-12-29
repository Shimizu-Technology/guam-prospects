/** The smaller drawings, made with the same loaf and crumbs as the opening. */
import { mound } from "./bag";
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

/** Where the bread was: one small heap and a few crumbs leading away. */
export function paintCrumbs(c: Ctx, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  const v = { x: w * 0.44, y: h * 0.74, k: w / 3.4 };
  mound(c, v, 0, 0, 0.72, 0.4, 5, 1, "#e5cfa4");
  mound(c, v, 0.98, 0.1, 0.26, 0.13, 9, 1, "#e5cfa4");
  mound(c, v, 1.42, 0.02, 0.12, 0.05, 21, 1, "#e5cfa4");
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
