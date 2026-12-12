import { privateAssets, privateImages } from "virtual:private-assets";

export interface PrivateImageRecord {
  kind: "photo" | "logo";
  width: number;
  height: number;
  widths: number[];
  formats: ("avif" | "webp")[];
  placeholder?: string;
}

export interface PrivateImage extends PrivateImageRecord {
  /** Largest WebP rendition, for <img src>. */
  src: string;
  /** `srcset` per format, smallest first. */
  srcSets: { type: string; srcSet: string }[];
}

const LOGO_CANDIDATES = ["logo.svg", "logo.png", "logo.webp", "logo.jpg"];

function assetUrl(slug: string, file: string): string {
  return `/assets-private/${encodeURIComponent(slug)}/${encodeURIComponent(file)}`;
}

/**
 * Returns a URL to an optional git-ignored private logo under
 * `assets-private/<slug>/` if it existed at build/dev time, otherwise null.
 */
export function getPrivateLogoUrl(slug: string): string | null {
  const files = privateAssets[slug];
  if (!files || files.length === 0) return null;

  for (const candidate of LOGO_CANDIDATES) {
    const match = files.find((f) => f.toLowerCase() === candidate);
    if (match) return assetUrl(slug, match);
  }
  return null;
}

/**
 * Looks up an optimized image written by `scripts/fetch-assets-<slug>.mjs`.
 * Returns null when the private assets are absent, so callers render their fallback.
 */
export function getPrivateImage(slug: string, name: string | undefined): PrivateImage | null {
  if (!name) return null;
  const record = privateImages[slug]?.[name];
  if (!record || record.widths.length === 0) return null;

  const srcSets = record.formats.map((fmt) => ({
    type: `image/${fmt}`,
    srcSet: record.widths.map((w) => `${assetUrl(slug, `${name}-${w}.${fmt}`)} ${w}w`).join(", "),
  }));
  const largest = record.widths[record.widths.length - 1];
  const fallbackFormat = record.formats.includes("webp") ? "webp" : record.formats[0];
  return { ...record, src: assetUrl(slug, `${name}-${largest}.${fallbackFormat}`), srcSets };
}
