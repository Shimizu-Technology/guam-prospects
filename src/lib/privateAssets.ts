import { privateImages } from "virtual:private-assets";

export interface PrivateImageRecord {
  kind: "photo" | "logo";
  width: number;
  height: number;
  widths: number[];
  formats: ("avif" | "webp")[];
  placeholder?: string;
  /** Fingerprint of its files, added by the build. It's in the address, because phones keep these pictures for a year. */
  v?: string;
}

export interface PrivateImage extends PrivateImageRecord {
  /** Largest WebP rendition, for <img src>. */
  src: string;
  /** `srcset` per format, smallest first. */
  srcSets: { type: string; srcSet: string }[];
}

/**
 * Looks up an optimized image written by `scripts/fetch-assets-<slug>.mjs`.
 * Returns null when the private assets are absent, so callers render their fallback.
 */
export function getPrivateImage(slug: string, name: string | undefined): PrivateImage | null {
  if (!name) return null;
  const record = privateImages[slug]?.[name];
  if (!record || record.widths.length === 0) return null;

  const url = (width: number, format: string) =>
    `/assets-private/${encodeURIComponent(slug)}/${encodeURIComponent(`${name}-${width}.${format}`)}${record.v ? `?v=${record.v}` : ""}`;
  const srcSets = record.formats.map((fmt) => ({
    type: `image/${fmt}`,
    srcSet: record.widths.map((w) => `${url(w, fmt)} ${w}w`).join(", "),
  }));
  const largest = Math.max(...record.widths);
  const fallbackFormat = record.formats.includes("webp") ? "webp" : "avif";
  return { ...record, src: url(largest, fallbackFormat), srcSets };
}
