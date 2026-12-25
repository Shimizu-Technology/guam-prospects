import { getPrivateImage } from "../../../lib/privateAssets";
import { SLUG } from "../data";

/** How the light falls on white vinyl laid over this surface, rendered with the picture. */
export const lightFor = (art: string) => getPrivateImage(SLUG, `${art}-light`)?.src ?? null;
