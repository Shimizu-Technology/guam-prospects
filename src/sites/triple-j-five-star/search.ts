import { useEffect, useState } from "react";
import { kept, SEARCH } from "./kept";

type Find = typeof import("./find");
/** Every word they type goes through here, so one it chokes on gets null, and the page and their words stay. */
interface Search {
  find: (query: string) => ReturnType<Find["find"]> | null;
  read: (text: string) => ReturnType<Find["read"]> | null;
  suits: (...about: Parameters<Find["suits"]>) => boolean | null;
  turns: (...about: Parameters<Find["turns"]>) => boolean | null;
  replaces: (...about: Parameters<Find["replaces"]>) => boolean | null;
  same: (...about: Parameters<Find["same"]>) => boolean | null;
}
const tried =
  <A extends unknown[], R>(run: (...given: A) => R) =>
  (...given: A): R | null => {
    try {
      return run(...given);
    } catch {
      return null;
    }
  };

/** The search has long word lists, so it loads apart from the pages. Null until it's here. */
let search: Search | null = null;
let coming: Promise<Search> | null = null;
export const ready = () => search;
export function loadSearch(): Promise<Search> {
  // Safari never asks again for a script that failed once, so it isn't asked for while there's no signal.
  if (!search && !navigator.onLine) return Promise.reject(new Error("offline"));
  coming ??= import("./find").then(
    (found) => (search = { find: tried(found.find), read: tried(found.read), suits: tried(found.suits), turns: tried(found.turns), replaces: tried(found.replaces), same: tried(found.same) }),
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
