import { getPrivateImage } from "../../lib/privateAssets";
import { useDistributor } from "./context";
import type { SitePhoto } from "./types";

/** A logo or badge from private assets for the current site, or null when absent. */
export function useSiteImage(name: string | undefined) {
  const { site } = useDistributor();
  return getPrivateImage(site.slug, name);
}

/**
 * A photo's own aspect ratio (from its private record) for a frame sized to the crop.
 * The fallback holds the frame when the private assets are absent.
 */
export function usePhotoAspect(photo: SitePhoto | undefined, fallback = "4 / 5"): string {
  const image = useSiteImage(photo?.image);
  return image ? `${image.width} / ${image.height}` : fallback;
}
