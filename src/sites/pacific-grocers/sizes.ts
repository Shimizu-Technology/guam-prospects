import type { CSSProperties } from "react";

/** Real width and height of each drawn item in centimeters, plus how much to enlarge the small ones on a mixed shelf. */
const cm: Record<string, [w: number, h: number, k: number]> = {
  "armour-treet": [9.7, 8.6, 1.3],
  "armour-premium-luncheon": [9.7, 8.6, 1.3],
  "armour-potted-meat": [6.4, 4.3, 1.45],
  "armour-vienna-original": [20.6, 12, 1.05],
  "armour-vienna-chicken": [20.6, 12, 1.05],
  "armour-beef-stew": [8.6, 11.2, 1.25],
  "arizona-fruit-punch": [7.2, 22.4, 1],
  "arizona-watermelon": [7.2, 22.4, 1],
  "arizona-mucho-mango": [7.2, 22.4, 1],
  "arizona-golden-bear": [6.7, 19, 1],
  "clorox-toilet-bowl-bleach": [9.6, 25, 1],
};

/** The drawing has 2.4 cm of air each side and 1.4 cm below its feet, which the shelf edge has to allow for. */
export const SOLO: Record<string, CSSProperties> = Object.fromEntries(
  Object.entries(cm).map(([id, [w, h, k]]) => [id, { "--w": w + 4.8, "--h": h + 3.6, "--k": k } as CSSProperties]),
);

/** How much of a row an item takes when a whole brand stands on one shelf: its own width, but never too narrow for its tag. */
export function shareOf(id: string): CSSProperties {
  const [w, , k] = cm[id] ?? [0, 0, 1];
  return { "--share": Math.max(w * k, 15) + 3 } as CSSProperties;
}

/** A row is only as tall as the tallest thing standing on it. */
export function rowHeight(items: readonly { id: string }[]): CSSProperties {
  const tallest = Math.max(...items.map(({ id }) => (cm[id]?.[1] ?? 0) * (cm[id]?.[2] ?? 1)));
  return { "--tallest": tallest } as CSSProperties;
}
