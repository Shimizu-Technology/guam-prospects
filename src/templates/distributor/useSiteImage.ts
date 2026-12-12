import { getPrivateImage } from "../../lib/privateAssets";
import { useDistributor } from "./context";

/** A logo or badge from private assets for the current site, or null when absent. */
export function useSiteImage(name: string | undefined) {
  const { site } = useDistributor();
  return getPrivateImage(site.slug, name);
}
