import { useSyncExternalStore } from "react";
import type { GoodsId } from "./art/Goods";

/** The search and its word lists. Nothing but Product lines needs them, so they load apart from the rest. */
type Finder = typeof import("./find");
let finder: Finder | "failed" | undefined;
let loading: Promise<void> | undefined;
const waiting = new Set<() => void>();

function settle(found: Promise<Finder>): Promise<void> {
  return found
    .then(async (loaded) => {
      // Building its lists takes a moment. In steps, so a tap or a letter never waits behind all of it.
      for (const step of [loaded.prepare, () => loaded.search("udon")]) {
        await new Promise((next) => setTimeout(next));
        step();
      }
      finder = loaded;
    })
    .catch(() => {
      finder ??= "failed";
    })
    .then(() => waiting.forEach((tell) => tell()));
}
export const loadFinder = () => (loading ??= settle(import("./find")));
/** Safari remembers a file that failed, even after a reload. A new address for the same file is asked for afresh. */
export async function loadFinderAgain() {
  const file = document.querySelector<HTMLLinkElement>('link[rel="modulepreload"][href*="/find-"]')?.href;
  if (file) await settle(import(/* @vite-ignore */ `${file}?again=${Date.now()}`) as Promise<Finder>);
  if (typeof finder !== "object") window.location.reload();
}

/** The search once it is here, "failed" if it could not load, or undefined while it is on its way. */
export const useFinder = () =>
  useSyncExternalStore(
    (tell) => {
      waiting.add(tell);
      return () => waiting.delete(tell);
    },
    () => finder,
  );
/** Never before the search has loaded: until then nobody is asked anything. */
export const movedOn = (id: GoodsId, text: string, as?: string) => typeof finder === "object" && finder.movedOn(id, text, as);
/** A line picked from a search was picked with the search loaded. Anything else names no fish. */
export const noFillets = (text?: string) => typeof finder === "object" && finder.noFillets(text);
