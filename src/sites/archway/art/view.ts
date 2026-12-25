import type { BandId } from "../data";
import { slab } from "./geometry";

/** What part of the drawing each band shows, in cup units. */
export const VIEW: Record<BandId, { top: number; bottom: number }> = {
  cups: { top: -122, bottom: 32 },
  frappe: { top: -28, bottom: slab("frappe").y1 + 25 },
  coffee: { top: slab("coffee").y0 - 25, bottom: slab("coffee").y1 + 24 },
  tea: { top: slab("tea").y0 - 24, bottom: slab("tea").y1 + 23 },
  smoothie: { top: slab("smoothie").y0 - 23, bottom: slab("smoothie").y1 + 22 },
  syrup: { top: slab("syrup").y0 - 22, bottom: slab("syrup").y1 + 38 },
  machines: { top: 426, bottom: 547 },
};
