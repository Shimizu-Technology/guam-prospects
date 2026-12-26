import type { CSSProperties } from "react";

/** Real width and height of each drawn item in centimeters, plus how much to enlarge the small ones on a mixed shelf. */
const cm: Record<string, [w: number, h: number, k: number]> = {
  "armour-treet": [10, 8.6, 1.62],
  "armour-premium-luncheon": [10, 8.6, 1.62],
  "armour-potted-meat": [6.4, 4.3, 1.82],
  "armour-vienna-original": [20.6, 12, 1.3],
  "armour-vienna-chicken": [20.6, 12, 1.3],
  "armour-beef-stew": [8.6, 9.6, 1.56],
  "arizona-fruit-punch": [7.2, 22.7, 1],
  "arizona-watermelon": [7.2, 22.7, 1],
  "arizona-mucho-mango": [7.2, 22.7, 1],
  "arizona-golden-bear": [6.8, 19.6, 1],
  "clorox-toilet-bowl-bleach": [8.9, 24.7, 1],
};

/** The drawing has 2.4 cm of air each side and 1.4 cm below its feet, which the shelf edge has to allow for. */
export const SOLO: Record<string, CSSProperties> = Object.fromEntries(
  Object.entries(cm).map(([id, [w, h, k]]) => [id, { "--w": w + 4.8, "--h": h + 3.6, "--k": k } as CSSProperties]),
);

/** A row is only as tall as the tallest thing standing on it. */
export function rowHeight(items: readonly { id: string }[]): CSSProperties {
  const tallest = Math.max(...items.map(({ id }) => (cm[id]?.[1] ?? 0) * (cm[id]?.[2] ?? 1)));
  return { "--tallest": tallest } as CSSProperties;
}

/** The scale at which a few of them fit side by side in the 34 by 30 cm gap. */
export function sideBySide(ids: readonly string[]): CSSProperties {
  const wide = ids.reduce((sum, id) => sum + (cm[id]?.[0] ?? 0) + 1, 0);
  const tall = Math.max(...ids.map((id) => cm[id]?.[1] ?? 0));
  return { "--fit": Math.min(1.2, 31 / wide, 25 / tall) } as CSSProperties;
}
