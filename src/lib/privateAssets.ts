import { privateAssets } from "virtual:private-assets";

const LOGO_CANDIDATES = ["logo.svg", "logo.png", "logo.webp", "logo.jpg"];

/**
 * Returns a URL to an optional git-ignored private logo under
 * `assets-private/<slug>/` if it existed at build/dev time, otherwise null.
 */
export function getPrivateLogoUrl(slug: string): string | null {
  const files = privateAssets[slug];
  if (!files || files.length === 0) return null;

  for (const candidate of LOGO_CANDIDATES) {
    const match = files.find((f) => f.toLowerCase() === candidate);
    if (match) {
      return `/assets-private/${encodeURIComponent(slug)}/${encodeURIComponent(match)}`;
    }
  }
  return null;
}
