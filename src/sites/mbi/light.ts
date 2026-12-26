import { useSyncExternalStore, type CSSProperties } from "react";
import { getPrivateImage, type PrivateImage } from "../../lib/privateAssets";

/** The two pictures. The panes are where the window opens onto this live sky, in picture units. */
export const PICTURES = {
  phone: { w: 780, h: 1100, pane: { x: 95, y: 411, w: 590, h: 322 }, horizon: 668, table: 796, bars: [390], bar: 516, body: 34 },
  desktop: { w: 1600, h: 680, pane: { x: 554, y: 84, w: 890, h: 326 }, horizon: 345, table: 468, bars: [851, 1148], bar: 191, body: 32 },
} as const;
export type PictureName = keyof typeof PICTURES;

export function paneStyle(picture: PictureName): CSSProperties {
  const { w, h, pane } = PICTURES[picture];
  return { left: `${(pane.x / w) * 100}%`, top: `${(pane.y / h) * 100}%`, width: `${(pane.w / w) * 100}%`, height: `${(pane.h / h) * 100}%` };
}

/** Where "Drag the sun" is lettered at each hour: inside one pane, clear of the window bars and what stands in front. */
export const HINTS: Record<PictureName, [x: number, y: number][]> = {
  phone: [[240, 590], [242, 478], [290, 590], [530, 480], [540, 590], [488, 474]],
  desktop: [[708, 270], [742, 150], [968, 222], [1000, 250], [1345, 262], [1246, 146]],
};

export type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const css = (c: Rgb) => `rgb(${c.map(Math.round).join(" ")})`;
export const mix = (a: Rgb, b: Rgb, f: number): Rgb => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

/** Sky top, middle and low, sea far and near, cloud, sun or moon. Sunrise falls at 0.55 and sunset at 3.5. */
const SKY: [at: number, colors: Rgb[]][] = (
  [
    [0, "#16205a #38407f #b56a79 #2a356f #18214f #3d4583 #fff2cf"],
    [0.55, "#4d79ae #e9a792 #ffc27a #a9808a #4e5f86 #f6c1a4 #ffe08a"],
    [1, "#7dbce0 #cfe3da #ffe3a3 #8fb9b9 #4b8f9f #fff4dc #fff3b8"],
    [2, "#3f9fd8 #7cc6ea #c9ebf3 #3ba6bd #1c7f9f #ffffff #fffbe0"],
    [3, "#6fa9c6 #f4cf8f #ffa552 #d29a62 #7f7f80 #ffe2b4 #fff4cc"],
    [3.5, "#3f417c #c8607a #ff8a4a #a45a60 #41386a #f08a78 #ffd07a"],
    [4, "#121742 #20285f #453b78 #171e4e #0d1234 #2f3670 #f7efd2"],
    [5, "#0a1030 #131c49 #1f2d61 #101844 #080c24 #1f2a5b #eef1f4"],
  ] as [number, string][]
).map(([at, list]) => [at, list.split(" ").map(rgb)]);

/** When each painted sky, sky-0 to sky-7, is the whole sky. */
export const SKY_AT = SKY.map(([at]) => at);

type Key = [at: number, value: number];
/** Across the window, 0 to 1. Always left to right, so dragging one way is always later. */
export const ACROSS: Record<PictureName, Key[]> = {
  phone: [[0, 0.115], [1, 0.25], [2, 0.41], [3, 0.61], [4, 0.8], [5, 0.9]],
  desktop: [[0, 0.09], [1, 0.25], [2, 0.41], [3, 0.72], [4, 0.8], [5, 0.92]],
};
/** Down the window, 0 at the top to 1 at the horizon. At each hour the sun or moon stands clear of the window bars. */
export const DOWN: Key[] = [[0, 0.22], [0.45, 1.25], [0.5, 1.25], [1, 0.63], [2, 0.2], [3, 0.62], [3.45, 1.2], [3.6, 1.2], [4, 0.23], [5, 0.2]];

export function along(keys: Key[], t: number): number {
  for (let i = 1; i < keys.length; i += 1) {
    const [a, va] = keys[i - 1] as Key;
    const [b, vb] = keys[i] as Key;
    if (t <= b) return va + (vb - va) * Math.max(0, (t - a) / (b - a));
  }
  return (keys[keys.length - 1] as Key)[1];
}

/** The other way round: a place across the window to a time on the table. */
export function timeAt(across: number, picture: PictureName): number {
  return along(ACROSS[picture].map(([t, x]) => [x, t]), across);
}

export function colorsAt(t: number): Rgb[] {
  let i = 1;
  while (i < SKY.length - 1 && t > (SKY[i] as [number, Rgb[]])[0]) i += 1;
  const [a, from] = SKY[i - 1] as [number, Rgb[]];
  const [b, to] = SKY[i] as [number, Rgb[]];
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return from.map((c, k) => mix(c, to[k] as Rgb, f));
}

const ART = import.meta.glob<string>("./art/*.svg", { eager: true, query: "?url", import: "default" });
const drawn = (name: string): string => ART[`./art/${name}.svg`] ?? "";

/** The painting's files. Builds without the private images show the simpler drawn version kept beside this file. */
export function painting(name: string): Pick<PrivateImage, "src" | "srcSets"> {
  return getPrivateImage("mbi", name) ?? { src: drawn(name), srcSets: [] };
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
export const usePicture = (): PictureName => (useMedia("(max-width: 759px)") ? "phone" : "desktop");
