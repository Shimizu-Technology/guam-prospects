/** The smaller drawings, made with the same loaf and crumbs as the opening. */
import { mound } from "./bag";
import { drawSheet } from "./sheet";
import type { Ctx } from "./solid";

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
