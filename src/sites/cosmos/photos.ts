import { getPrivateImage } from "../../lib/privateAssets";
import { sizeOf, UNIT, usual, type Size } from "./sizes";

/** A shelf tag for a name: one line, or two that split about even. */
export function tagLines(name: string): string[] {
  const words = name.split(" ");
  if (name.length < 9 || words.length < 2) return [name];
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  return cuts.sort((a, b) => Math.max(...a.map((line) => line.length)) - Math.max(...b.map((line) => line.length)))[0]!;
}
export function tagSize(name: string): Size {
  const lines = tagLines(name);
  return { w: Math.min(190, Math.max(92, 36 + 15 * Math.max(...lines.map((line) => line.length)))), h: lines.length > 1 ? 96 : 76 };
}

/** The photo to show, if the private pictures are in this build. */
export const photoOf = (drawing: string) => (getPrivateImage("cosmos", usual(drawing)) ? usual(drawing) : undefined);
/** How big it stands: the photo's own size, or the tag's when there's no photo. */
export const packSize = (drawing: string, name: string): Size => (photoOf(drawing) ? sizeOf(drawing) : tagSize(name));

/** A phone's screen is three to one, and the wall's own files are made for that. */
export const acrossOf = (drawing: string, wide = 0) => `${Math.floor(Math.max(wide, (sizeOf(drawing).w / UNIT) * 5.2))}px`;
/** The files the wall shows, for a page that's a tap away from it. */
export const wallPhotos = (ids: string[]) => ids.map((id) => ({ name: usual(id), sizes: acrossOf(id) }));
