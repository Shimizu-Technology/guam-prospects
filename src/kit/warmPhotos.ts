import { getPrivateImage } from "../lib/privateAssets";

export interface WarmPhoto {
  name: string;
  /** The phone crop, as in SitePhoto. */
  mobileName?: string;
  sizes?: string;
  /** When the phone crop shows. */
  tall?: string;
}

/** They've asked their phone to use less data. */
export const savingData = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Kept, or the browser may drop a picture nobody holds before it has arrived. */
const held = new Map<string, HTMLImageElement>();

/**
 * Fetches pictures a tap away (the other sheets, the next page's shelf), so they're there at once.
 * It asks for exactly the file the page will show. Call it in an effect; it waits for the page to
 * finish opening, and does nothing for someone saving data. Returns the effect's clean-up.
 */
export function warmPhotos(slug: string, photos: readonly WarmPhoto[]): () => void {
  if (savingData()) return () => {};
  let timer = 0;
  const go = () => {
    timer = window.setTimeout(() => {
      for (const { name, mobileName, sizes = "100vw", tall = "(max-width: 699px)" } of photos) {
        const image = getPrivateImage(slug, name);
        const key = `${slug}/${name}/${mobileName ?? ""}/${sizes}`;
        if (!image || held.has(key)) continue;
        const picture = document.createElement("picture");
        const add = (type: string, srcset: string, wide: string, media?: string) => {
          const source = document.createElement("source");
          if (media) source.media = media;
          source.type = type;
          source.sizes = wide;
          source.srcset = srcset;
          picture.append(source);
        };
        getPrivateImage(slug, mobileName)?.srcSets.forEach((s) => add(s.type, s.srcSet, "100vw", tall));
        image.srcSets.forEach((s) => add(s.type, s.srcSet, sizes));
        const img = document.createElement("img");
        img.fetchPriority = "low";
        // The next visit to the page may try again.
        img.onerror = () => held.delete(key);
        picture.append(img);
        img.src = image.src;
        held.set(key, img);
      }
    }, 500);
  };
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("load", go);
  };
}
