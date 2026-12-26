/**
 * The search and its word lists load apart from the pages, so nobody waits for them to see the bread.
 */
export type { Found } from "./search";
export type Find = typeof import("./search").find;

let loaded: Find | null = null;
let coming: Promise<Find> | undefined;

/** The search, if it's already here. */
export const ready = () => loaded;

export function loadSearch(): Promise<Find> {
  coming ??= import("./search").then(
    (m) => (loaded = m.find),
    (e: unknown) => {
      // The next search tries again.
      coming = undefined;
      throw e;
    },
  );
  return coming;
}
