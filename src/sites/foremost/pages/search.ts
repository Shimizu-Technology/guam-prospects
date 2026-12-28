import { useEffect, useReducer, useState } from "react";

type Search = typeof import("../find") & typeof import("../typing") & typeof import("./Results");
/** Stands where the rows go while a name is half typed. */
export const KEEP_GOING = "Keep typing, or ask us.";
let loaded: Search | undefined;
export const loadSearch = () =>
  Promise.all([import("../find"), import("../typing"), import("./Results")]).then(([find, typing, results]) => {
    loaded = { ...find, ...typing, ...results };
  });

/** The search, once it's here. It's fetched when the page is idle, or at once when there are words to look up. The words wait in the box. */
export function useSearch(wanted: boolean): { search: Search | undefined; failed: boolean } {
  const [, arrived] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wanted || loaded) return;
    let here = true;
    loadSearch().then(
      () => here && arrived(),
      () => here && setFailed(true),
    );
    return () => {
      here = false;
    };
  }, [wanted]);
  return { search: loaded, failed: failed && !loaded };
}

/** Safari remembers a file that failed and won't ask for it again, even on a fresh page, so each one is fetched anew first. */
export async function retrySearch() {
  const files = performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => /\/assets\/[^/]+\.js$/.test(name));
  const links = [...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map((link) => link.href);
  await Promise.allSettled([...new Set([...files, ...links])].map((file) => fetch(file, { cache: "reload" })));
  // The words are in the address, so they're still in the box.
  window.location.reload();
}
