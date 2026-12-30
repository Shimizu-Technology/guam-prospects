import type { BandId, LayerId } from "../data";
import { slab } from "./geometry";

/** What part of the drawing each band shows, in cup units. */
export const VIEW: Record<BandId, { top: number; bottom: number }> = {
  cups: { top: -88, bottom: 32 },
  frappe: { top: -28, bottom: slab("frappe").y1 + 25 },
  coffee: { top: slab("coffee").y0 - 25, bottom: slab("coffee").y1 + 24 },
  tea: { top: slab("tea").y0 - 24, bottom: slab("tea").y1 + 23 },
  smoothie: { top: slab("smoothie").y0 - 23, bottom: slab("smoothie").y1 + 22 },
  syrup: { top: slab("syrup").y0 - 22, bottom: slab("syrup").y1 + 38 },
  machines: { top: 426, bottom: 531 },
};

/** Where each layer's name sits on the glass. */
export const LABEL_Y: Record<LayerId, number> = { frappe: 50, coffee: 133, tea: 215, smoothie: 295, syrup: 375 };
