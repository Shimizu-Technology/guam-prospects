import type { Found } from "./find";

export type Find = (typed: string) => Found;

/** The search has long word lists, so it loads apart from the pages. If it can't load, every search still ends in "Ask us". */
const unmatched: Find = (typed) => ({ typed, matches: [], all: false, several: false, closest: [], byName: false, maybe: [], need: false, missed: [] });
let search: Find | null = null;

export const ready = (): Find | null => search;
export const loadSearch = (): Promise<Find> =>
  import("./find").then(
    (m) => (search = m.find),
    () => unmatched,
  );
