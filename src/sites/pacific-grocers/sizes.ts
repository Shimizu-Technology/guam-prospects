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

/** The smallest can stands two high on its own shelf, as a store would stack it. */
export const highOf = (id: string) => (id === "armour-potted-meat" ? 2 : 1);

/** A row is only as tall as the tallest thing standing on it. */
export function rowHeight(items: readonly { id: string }[]): CSSProperties {
  const tallest = Math.max(...items.map(({ id }) => (cm[id]?.[1] ?? 0) * (cm[id]?.[2] ?? 1) * highOf(id)));
  return { "--tallest": tallest } as CSSProperties;
}

/** The smallest can would be too small to read beside the rest at true size. */
const small = (id: string) => (id === "armour-potted-meat" ? 1.45 : 1);
export const STACKED: Record<string, CSSProperties> = Object.fromEntries(Object.entries(SOLO).map(([id, size]) => [id, { ...size, "--k": small(id) } as CSSProperties]));

/** What the gap holds with air at each side, so nothing touches the cans and tins beside it. */
const WIDTH = 23.5;
/** Three of one thing side by side, one deep. */
export function rowOf(id: string): { columns: string[][]; style: CSSProperties } {
  const across = 3 * (cm[id]?.[0] ?? 0);
  const fit = Math.min(1.5, WIDTH / (across + 1));
  return { columns: [[id], [id], [id]], style: { "--fit": fit, "--between": 0.5 } as CSSProperties };
}
/**
 * How a few of them stand together in the gap. Cans go two
 * high, the way a store would stack them. When there still isn't the width, bottles stand partly behind each other.
 */
export function together(ids: readonly string[]): { columns: string[][]; style: CSSProperties } {
  const wide = (id: string) => (cm[id]?.[0] ?? 0) * small(id);
  const tall = (id: string) => (cm[id]?.[1] ?? 0) * small(id);
  const cans = ids.filter((id) => tall(id) <= 12).sort((a, b) => wide(a) - wide(b));
  const columns: string[][] = [];
  if (ids.length > 2) for (; cans.length > 1; ) columns.push(cans.splice(-2));
  for (const id of ids) if (!columns.flat().includes(id)) columns.push([id]);
  // With three or more stacks already, the last small can goes on top of the lowest one.
  const height = (column: string[]) => column.reduce((sum, id) => sum + tall(id), 0);
  const lone = columns.length > 2 ? columns.find((column) => column.length === 1 && height(column) <= 12) : undefined;
  const under = lone && columns.filter((column) => column.length === 2 && height(column) + height(lone) <= 27)[0];
  if (lone && under) {
    under.push(...lone);
    under.sort((a, b) => wide(a) - wide(b));
    columns.splice(columns.indexOf(lone), 1);
  }
  const across = columns.reduce((sum, column) => sum + Math.max(...column.map(wide)), 0);
  const high = Math.max(...columns.map(height));
  const narrowest = Math.min(...columns.map((column) => Math.max(...column.map(wide))));
  const gaps = Math.max(1, columns.length - 1);
  const least = across - gaps * narrowest * 0.42;
  const fit = Math.min(1.5, 27 / high, Math.max(WIDTH / (across + gaps), Math.min(0.95, WIDTH / least)));
  return { columns, style: { "--fit": fit, "--between": Math.min(1, (WIDTH / fit - across) / gaps) } as CSSProperties };
}

/** How wide a package shows at most: the six-packs are three times the width of a bottle. */
export const showsAt = (id: string) => `(max-width: 699px) ${id.startsWith("armour-vienna") ? "46vw" : "34vw"}, ${id.startsWith("armour-vienna") ? "360px" : "240px"}`;
