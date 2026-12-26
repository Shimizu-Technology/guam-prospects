import type { Found } from "./find";

export type Find = (typed: string) => Found;

/** The search has long word lists, so it loads apart from the pages. */
let search: Find | null = null;

export const ready = (): Find | null => search;
/** Null when it couldn't load. The page then offers to try again, and asking still works. */
export const loadSearch = (): Promise<Find | null> =>
  import("./find").then(
    (m) => (search = m.find),
    () => null,
  );

/** Safari remembers a file that failed and won't ask for it again, even on a fresh page, so each one is fetched anew first. */
export async function retrySearch() {
  const files = performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => /\/assets\/[^/]+\.js$/.test(name));
  const links = [...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map((link) => link.href);
  await Promise.allSettled([...new Set([...files, ...links])].map((file) => fetch(file, { cache: "reload" })));
  // The words are in the address, so they're still in the box.
  window.location.reload();
}
