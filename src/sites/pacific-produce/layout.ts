import type { CSSProperties } from "react";
import trays from "./tray.json";

export { trays };
export type TrayName = keyof typeof trays;
export interface Well {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  flat?: boolean;
}

/** Letters pressed into the steel. */
export interface Stamp {
  text: string;
  x: number;
  y: number;
  size: number;
}

/** From this width a picture with two shapes uses the wide one. */
export const WIDE = "(min-width: 1000px)";
/** The opening tray and the food list's turn on their side a little sooner. */
export const EARLY = "(min-width: 900px)";
/** The food list's tray is one row of labels, so it lies flat as soon as they fit. */
export const STRIP = "(min-width: 700px)";
/** When a picture with two shapes turns on its side. */
export type Turns = "early" | "strip";
export const TURNS = { early: EARLY, strip: STRIP };

const pct = (n: number) => `${+(n * 100).toFixed(3)}%`;

/** Where a compartment sits on its tray, for both shapes. `pad` takes in half the ridge round it. */
export function place(phone: [TrayName, string], desktop: [TrayName, string], pad: [number, number] = [0, 0]): CSSProperties {
  const out: Record<string, string> = {};
  for (const [prefix, [name, id], extra] of [["p", phone, pad[0]], ["d", desktop, pad[1]]] as const) {
    const tray = trays[name];
    const well = (tray.wells as Record<string, Well>)[id]!;
    out[`--${prefix}x`] = pct((well.x - extra) / tray.width);
    out[`--${prefix}y`] = pct((well.y - extra) / tray.height);
    out[`--${prefix}w`] = pct((well.w + 2 * extra) / tray.width);
    out[`--${prefix}h`] = pct((well.h + 2 * extra) / tray.height);
    out[`--${prefix}r`] = `${+(((well.r + extra) / tray.width) * 100).toFixed(3)}cqw`;
  }
  return out as CSSProperties;
}
