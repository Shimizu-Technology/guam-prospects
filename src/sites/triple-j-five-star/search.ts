import { useEffect, useState } from "react";
import { kept, SEARCH } from "./kept";

type Search = typeof import("./find");

/** The search has long word lists, so it loads apart from the pages. Null until it's here. */
let search: Search | null = null;
let coming: Promise<Search> | null = null;
export const ready = () => search;
export function loadSearch(): Promise<Search> {
  // Safari never asks again for a script that failed once, so it isn't asked for while there's no signal.
  if (!search && !navigator.onLine) return Promise.reject(new Error("offline"));
  coming ??= import("./find").then(
    (found) => (search = found),
    (error: unknown) => {
      // The next search tries again.
      coming = null;
      throw error;
    },
  );
  return coming;
}

/** The search for a page that has one. It starts loading with the page. If it couldn't, it tries again with the next search, or when the signal is back. */
export function useSearch(query: string): { search: Search | null; failed: boolean } {
  const [state, set] = useState({ search, failed: false });
  const here = state.search !== null;
  useEffect(() => {
    if (here) return;
    let gone = false;
    const load = () =>
      void loadSearch().then(
        (found) => gone || set({ search: found, failed: false }),
        () => gone || set({ search: null, failed: true }),
      );
    load();
    window.addEventListener("online", load);
    return () => {
      gone = true;
      window.removeEventListener("online", load);
    };
  }, [here, query]);
  return state;
}

/** Someone who comes back with a search in the box gets it read, so Ask can open with their island. */
export function readKept(then: () => void = () => {}) {
  if (!search && kept(SEARCH)?.trim()) loadSearch().then(then, () => {});
}
