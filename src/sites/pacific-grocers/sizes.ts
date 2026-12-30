import type { CSSProperties } from "react";
import { PUBLISHED_ITEMS } from "./data";

/**
 * Real width and height of each package in centimeters, the height as its photo shows it. `lid` is how much of the top is
 * seen from above, which is what the next one stacked on it covers.
 */
const cm: Record<string, { w: number; h: number; lid: number; high: number }> = {
  "armour-treet": { w: 10, h: 10, lid: 0.75, high: 2 },
  "armour-premium-luncheon": { w: 10, h: 10, lid: 0.75, high: 2 },
  "armour-potted-meat": { w: 6.8, h: 5.05, lid: 1.15, high: 3 },
  "armour-vienna-original": { w: 20.2, h: 9.1, lid: 2.5, high: 2 },
  "armour-vienna-chicken": { w: 20.2, h: 9.1, lid: 2.5, high: 2 },
  "armour-beef-stew": { w: 9.5, h: 9.8, lid: 1.3, high: 2 },
  "arizona-fruit-punch": { w: 7, h: 22.7, lid: 0, high: 1 },
  "arizona-watermelon": { w: 7, h: 22.7, lid: 0, high: 1 },
  "arizona-mucho-mango": { w: 7, h: 22.7, lid: 0, high: 1 },
  "arizona-golden-bear": { w: 7.4, h: 18.7, lid: 0, high: 1 },
  "clorox-toilet-bowl-bleach": { w: 9.1, h: 25, lid: 0, high: 1 },
};
const of = (id: string) => cm[id] ?? { w: 8, h: 10, lid: 0, high: 1 };

export const packStyle = (id: string): CSSProperties => ({ "--w": of(id).w, "--h": of(id).h, "--lid": of(id).lid }) as CSSProperties;
/** One centimeter in a place 88 by 58 pixels. Here each one fills its own row, so they aren't to one scale. */
export const thumbScale = (id: string) => `${Math.min(58 / of(id).h, 84 / of(id).w).toFixed(3)}px`;
/** How many high it stands, the way a store stacks it. Every shelf is one scale, so a small can stays small. */
export const highOf = (id: string) => of(id).high;
/** One picture for every place a package stands, so it's fetched once and it's there the next time. */
export const packSizes = (id: string) => `(max-width: 699px) ${Math.round(of(id).w * 2.6)}vw, ${Math.round(of(id).w * 16)}px`;

const heightOf = (column: readonly string[]) => column.reduce((sum, id, i) => sum + of(id).h - (i > 0 ? of(id).lid : 0), 0);
const widthOf = (column: readonly string[]) => Math.max(...column.map((id) => of(id).w));

/** A row is only as tall as the tallest thing standing on it. */
export const rowHeight = (items: readonly { id: string }[]): CSSProperties =>
  ({ "--tallest": Math.max(...items.map(({ id }) => heightOf(Array.from({ length: highOf(id) }, () => id)))).toFixed(2) }) as CSSProperties;

/** The search names a few groups. These are what's in them. */
const GROUPS: Record<string, string[]> = {
  "mix-vienna": ["armour-vienna-original", "armour-vienna-chicken"],
  "mix-luncheon": ["armour-treet", "armour-premium-luncheon"],
  "mix-tallboy": ["arizona-fruit-punch", "arizona-watermelon", "arizona-mucho-mango"],
  "mix-arizona": PUBLISHED_ITEMS.filter((item) => item.brand === "AriZona").map((item) => item.id),
  "mix-armour": PUBLISHED_ITEMS.filter((item) => item.brand === "Armour").map((item) => item.id),
};
export const idsIn = (picture: string): string[] => GROUPS[picture] ?? picture.split("+");

export const COUNTS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven"];

/** The tallest thing sold here, and the air between two stacks. */
export const TALLEST = 25;
const AIR = 0.7;
/**
 * How what they asked for stands in the gap: one thing stacked as a store would, or a few side by side with the cans two high.
 * `wide` is the room it takes, so the shelf can open to fit it.
 */
export function standing(picture: string): { columns: string[][]; wide: number } {
  const ids = idsIn(picture);
  const [only] = ids;
  let columns: string[][];
  if (only && ids.length === 1) columns = [Array.from({ length: highOf(only) }, () => only)];
  else {
    columns = [];
    // The lowest first, so like stands on like and the wider one is underneath.
    const cans = ids.filter((id) => of(id).h <= 12).sort((a, b) => of(a).w - of(b).w);
    while (cans.length > 1 && (ids.length > 2 || ids.every((id) => of(id).w > 12))) columns.push(cans.splice(-2));
    for (const id of ids) if (!columns.flat().includes(id)) columns.push([id]);
  }
  return { columns, wide: columns.reduce((sum, column) => sum + widthOf(column), 0) + AIR * (columns.length - 1) };
}
