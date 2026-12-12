import type { CSSProperties } from "react";
import type { CatalogZone } from "./types";

const NEUTRAL_ZONE: Pick<CatalogZone, "color" | "ink" | "tint"> = {
  color: "#4e4a55",
  ink: "#3a3740",
  tint: "#ecebef",
};

/** Inline custom properties (--z, --z-ink, --z-tint) that zone-colored elements read. */
export function zoneStyle(zone: Pick<CatalogZone, "color" | "ink" | "tint"> | undefined): CSSProperties {
  const z = zone ?? NEUTRAL_ZONE;
  return { "--z": z.color, "--z-ink": z.ink, "--z-tint": z.tint } as CSSProperties;
}
